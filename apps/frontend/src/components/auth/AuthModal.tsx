"use client";

import { useState } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { X } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { login, register } = useAuth();
  const [isLoginView, setIsLoginView] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Form State
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLoginView) {
        await login(formData.email, formData.password);
      } else {
        await register(formData.email, formData.password, formData.name);
      }
      onClose(); // Close on success
    } catch (err: any) {
      setError(err.message || 'Er is iets misgegaan. Probeer het opnieuw.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div 
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="px-8 py-6 border-b bg-gray-50 flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {isLoginView ? 'Welkom terug' : 'Account aanmaken'}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {isLoginView ? 'Log in om je bestellingen te bekijken' : 'Maak een account voor sneller afrekenen'}
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
              {error}
            </div>
          )}

          {!isLoginView && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Naam</label>
              <input 
                type="text" 
                required 
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                placeholder="Jouw naam"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input 
              type="email" 
              required 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
              placeholder="naam@voorbeeld.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Wachtwoord</label>
            <input 
              type="password" 
              required 
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent outline-none transition-all"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 mt-4 rounded-lg font-bold text-white bg-black hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? 'Laden...' : (isLoginView ? 'Inloggen' : 'Registreren')}
          </button>
        </form>

        {/* Footer Toggle */}
        <div className="p-4 text-center border-t text-sm text-gray-600 bg-gray-50">
          {isLoginView ? "Nog geen account? " : "Heb je al een account? "}
          <button 
            type="button"
            onClick={() => {
              setIsLoginView(!isLoginView);
              setError('');
            }} 
            className="font-bold underline text-gray-900 hover:text-black"
          >
            {isLoginView ? 'Registreer hier' : 'Log in'}
          </button>
        </div>

      </div>
    </div>
  );
}