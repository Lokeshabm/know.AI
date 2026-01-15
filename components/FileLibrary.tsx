
import React, { useRef, useState } from 'react';
import { FileMetadata } from '../types';

interface FileLibraryProps {
  files: FileMetadata[];
  onAddFile: (file: FileMetadata) => void;
  onRemoveFile: (id: string) => void;
}

// Safety limit: 1MB per text file to prevent token explosion
const MAX_FILE_CHARS = 1000000; 

const FileLibrary: React.FC<FileLibraryProps> = ({ files, onAddFile, onRemoveFile }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsUploading(true);
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const isImage = file.type.startsWith('image/');
        
        // Skip huge binary files that aren't images
        if (!isImage && file.size > 2 * 1024 * 1024) {
          console.warn(`Skipping ${file.name}: File too large (>2MB)`);
          continue;
        }

        const content = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            let res = e.target?.result as string;
            // Truncate if it's a massive text file
            if (!isImage && res.length > MAX_FILE_CHARS) {
              res = res.substring(0, MAX_FILE_CHARS) + "\n... [TRUNCATED]";
            }
            resolve(res);
          };
          reader.onerror = (e) => reject(new Error("Failed to read file"));
          
          if (isImage) {
            reader.readAsDataURL(file);
          } else {
            reader.readAsText(file);
          }
        });

        const newFile: FileMetadata = {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: file.type || 'text/plain',
          size: file.size,
          uploadDate: new Date().toISOString(),
          content: content,
          isImage: isImage
        };

        onAddFile(newFile);
      }
    } catch (err) {
      console.error("File processing error:", err);
      alert("There was an error processing your files.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Knowledge Base</h3>
        <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
          {files.length}
        </span>
      </div>

      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className="relative flex items-center justify-center w-full px-4 py-6 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl hover:border-indigo-400 hover:bg-indigo-50 transition-all group mb-8 overflow-hidden"
      >
        {isUploading && (
          <div className="absolute inset-0 bg-indigo-600/5 backdrop-blur-sm flex items-center justify-center z-10">
            <div className="flex space-x-1">
              <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce"></div>
              <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
            </div>
          </div>
        )}
        <div className="flex flex-col items-center">
          <svg className={`w-10 h-10 ${isUploading ? 'opacity-0' : 'text-slate-400 group-hover:text-indigo-500'} mb-2 transition-colors`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <span className={`text-xs font-semibold ${isUploading ? 'opacity-0' : 'text-slate-500 group-hover:text-indigo-600'}`}>
            Drop or click to upload
          </span>
        </div>
      </button>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        multiple
      />

      <div className="space-y-3 flex-1 overflow-y-auto pr-1">
        {files.length === 0 ? (
          <div className="text-center py-12 px-4 border border-slate-100 rounded-2xl bg-white/50">
            <p className="text-slate-400 text-xs leading-relaxed font-medium">
              Upload documents or images to train your AI. Large files will be optimized automatically.
            </p>
          </div>
        ) : (
          files.map(file => (
            <div 
              key={file.id} 
              className="group flex items-center p-3 bg-white border border-slate-100 rounded-xl shadow-sm hover:shadow-md hover:border-indigo-100 transition-all cursor-default"
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mr-3 flex-shrink-0 ${file.isImage ? 'bg-amber-50 text-amber-500' : 'bg-blue-50 text-blue-500'}`}>
                {file.isImage ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-700 truncate" title={file.name}>
                  {file.name}
                </p>
                <p className="text-[10px] text-slate-400 font-medium">
                  {formatSize(file.size)}
                </p>
              </div>
              <button 
                onClick={() => onRemoveFile(file.id)}
                className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
                title="Remove from knowledge base"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default FileLibrary;
