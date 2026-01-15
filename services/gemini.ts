
import { GoogleGenAI, Part } from "@google/genai";
import { FileMetadata, Message } from "../types";

// Maximum characters to send in the context to prevent token overflow (approx 200k-250k tokens)
const MAX_CONTEXT_CHARS = 800000;

export const askKnowledgeBase = async (
  query: string,
  history: Message[],
  files: FileMetadata[]
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  if (!process.env.API_KEY) {
    return "Error: API Key is not configured. Please ensure your environment is set up correctly.";
  }

  // Construct context from uploaded files with truncation logic
  let contextText = "CONTEXT FROM USER KNOWLEDGE BASE:\n\n";
  const imageParts: Part[] = [];
  let currentChars = 0;

  for (const file of files) {
    if (file.isImage) {
      imageParts.push({
        inlineData: {
          mimeType: file.type,
          data: file.content.split(',')[1]
        }
      });
    } else {
      const fileHeader = `--- START FILE: ${file.name} ---\n`;
      const fileFooter = `\n--- END FILE ---\n\n`;
      
      // Check if we have space for at least some of this file
      if (currentChars < MAX_CONTEXT_CHARS) {
        const remainingSpace = MAX_CONTEXT_CHARS - currentChars;
        let contentToAppend = file.content;
        
        if (contentToAppend.length > remainingSpace) {
          contentToAppend = contentToAppend.substring(0, remainingSpace) + "... [TRUNCATED DUE TO SIZE]";
        }
        
        const segment = fileHeader + contentToAppend + fileFooter;
        contextText += segment;
        currentChars += segment.length;
      }
    }
  }

  const systemInstruction = `You are KnowBot AI, a specialized knowledge assistant. 
Your sole purpose is to answer questions based on the provided documents and images.

RULES:
1. Only use the provided context to answer. 
2. If the information is missing, say: "I couldn't find information about that in your uploaded files."
3. Be concise, professional, and accurate.
4. If the context is truncated, inform the user if their question might rely on the missing part.

${contextText}`;

  const contents = [];
  
  // Keep only the last 10 messages for history to save tokens and maintain focus
  const recentHistory = history.slice(-10);
  
  recentHistory.forEach(msg => {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    });
  });

  contents.push({
    role: 'user',
    parts: [
      ...imageParts,
      { text: query }
    ]
  });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.1, // Even lower for maximum grounding in KB
      }
    });

    if (!response || !response.text) {
      return "I processed your request but didn't receive a text response. Please try rephrasing.";
    }

    return response.text;
  } catch (error: any) {
    console.error("Gemini API Error Detail:", error);
    
    let errorMessage = "Failed to connect to AI brain.";
    if (error?.message) {
      if (error.message.includes("maximum number of tokens")) {
        errorMessage = "The uploaded files are too large for the current AI context. Please try removing some files or using smaller documents.";
      } else if (error.message.includes("401") || error.message.includes("API key")) {
        errorMessage = "Invalid or expired API Key.";
      } else if (error.message.includes("429")) {
        errorMessage = "Rate limit exceeded. Please wait a moment.";
      } else {
        errorMessage = `API Error: ${error.message}`;
      }
    }
    
    return `Error: ${errorMessage}`;
  }
};
