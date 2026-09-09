"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface User {
  id: string | number;
  email: string;
  name?: string;
  role?: string;
  company?: any[];
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  
  const API_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
  const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';

  // 1. Check if user is already logged in (on page load)
  useEffect(() => {
    const checkUser = async () => {
      try {
        const res = await fetch(`${API_URL}/api/users/me`, {
          credentials: 'include', // Sends the httpOnly cookie to backend
          headers: { 'Content-Type': 'application/json' },
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.user) setUser(data.user);
        }
      } catch (e) {
        console.error("Auth check failed", e);
      } finally {
        setIsLoading(false);
      }
    };
    checkUser();
  }, [API_URL]);

  // 2. Login Function
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', 
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) throw new Error('Invalid credentials');

      const data = await res.json();
      setUser(data.user);
      router.refresh(); 
    } catch (e) {
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Register Function (With API Key for Company Assignment)
  const register = async (email: string, password: string, name: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          // ⚠️ THIS IS CRITICAL: Send the Shop's API Key
        //  'NEXT_PUBLIC_API_KEY': API_KEY 
        },
        body: JSON.stringify({ 
          email, 
          password, 
          name 
          // We do NOT send 'company' or 'role' here. The Backend Hook handles that.
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.errors?.[0]?.message || 'Registration failed');
      }

      // Automatically login after successful registration
      await login(email, password);
    } catch (e) {
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Logout Function
  const logout = async () => {
    try {
      await fetch(`${API_URL}/api/users/logout`, { 
        method: 'POST',
        credentials: 'include' 
      });
      setUser(null);
      router.push('/');
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};