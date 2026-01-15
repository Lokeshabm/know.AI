
import { User } from "../types";

const STORAGE_KEY = 'knowbot_users';
const SESSION_KEY = 'knowbot_session';

export const register = (email: string, name: string, password: string): User => {
  const users = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (users.find((u: any) => u.email === email)) {
    throw new Error("User already exists");
  }
  const newUser: User = { id: Math.random().toString(36).substr(2, 9), email, name };
  users.push({ ...newUser, password });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  localStorage.setItem(SESSION_KEY, JSON.stringify(newUser));
  return newUser;
};

export const login = (email: string, password: string): User => {
  const users = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  const user = users.find((u: any) => u.email === email && u.password === password);
  if (!user) {
    throw new Error("Invalid credentials");
  }
  const sessionUser: User = { id: user.id, email: user.email, name: user.name };
  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  return sessionUser;
};

export const getCurrentUser = (): User | null => {
  const session = localStorage.getItem(SESSION_KEY);
  return session ? JSON.parse(session) : null;
};

export const logout = () => {
  localStorage.removeItem(SESSION_KEY);
};
