'use client';

import { useMemo, useState } from 'react';
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper';
import Link from 'next/link';
import Image from 'next/image';
import { User, Menu, X, Package, LogOut } from 'lucide-react'; // Added Icons
import { CartButton } from './CartButton';

// --- NEW IMPORTS ---
import { useAuth } from '@/providers/AuthProvider';
import { AuthModal } from '@/components/auth/AuthModal';
import { OrdersModal } from '@/components/layout/OrdersModal';

interface NavLink {
  label: string;
  href: string;
  type: 'link' | 'cart' | 'login';
}

interface Logo {
  url: string;
  thumbhash?: string;
}

interface HeaderProps {
  navigation?: NavLink[];
  logo?: Logo;
}

export function Header({
  navigation = [],
  logo,
}: HeaderProps) {
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // --- AUTH STATE ---
  const { user, logout } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOrdersModal, setShowOrdersModal] = useState(false);

  const dataUrl = useMemo(() => {
    if (logo?.thumbhash) {
      try {
        return thumbHashToDataURL(Buffer.from(logo.thumbhash, 'base64'));
      } catch (error) {
        console.warn('Failed to generate thumbhash data URL:', error);
        return '';
      }
    }
    return '';
  }, [logo?.thumbhash]);

  const navLinks = navigation.filter(item => item.type === 'link');
  const actionLinks = navigation.filter(item => item.type === 'cart' || item.type === 'login');

  return (
    <>
      {/* Backdrop to cover the gap above the header */}
      <div 
        className="fixed top-0 left-0 right-0 h-4 z-40"
        style={{ backgroundColor: 'var(--background)' }}
      />
      
      <header
        className="container mx-auto mt-4 flex items-center justify-between rounded p-1 shadow-lg sticky top-4 z-40"
        style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' } as React.CSSProperties}
      >
        {/* 1. Logo Section */}
        <Link href="/" className="flex items-center gap-0">
          <div style={{ backgroundColor: 'var(--surface)', maxHeight: '60px' }} className="rounded p-1 m-2">
            {logo && logo.url ? (
              <Image 
                src={logo.url.startsWith('http') ? logo.url : new URL(logo.url, backendOrigin).href} 
                alt="Logo" 
                width={100} 
                height={60} 
                placeholder={dataUrl ? "blur" : "empty"}
                blurDataURL={dataUrl || undefined}
                priority
                style={{ maxHeight: '100px', objectFit: 'contain', marginTop: '-18px' }}
              />
            ) : (
              <Image 
                src="/iconlogo.svg" 
                alt="Logo" 
                width={100} 
                height={80}
                priority
                style={{ maxHeight: '100px', objectFit: 'contain', marginTop: '-18px' }}
              />
            )}
          </div>
        </Link>

        {/* 2. Desktop Navigation Links */}
        <nav className="hidden md:block">
          <ul className="flex items-center gap-6">
            {navLinks.map((item, index) => (
              <li key={index}>
                <Link href={item.href || '/'} className="transition-opacity hover:opacity-80 font-medium">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* 3. Actions Section */}
        <div className="flex items-center gap-2 pr-2">
          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-4">
            {actionLinks.map((item, index) => {
              
              if (item.type === 'cart') {
                return <CartButton key={index} />;
              }

              if (item.type === 'login') {
                // --- LOGGED IN VIEW ---
                if (user) {
                  return (
                    <div key={index} className="flex items-center gap-3">
                      <span className="text-sm font-medium opacity-90 hidden lg:block">
                        Hi, {user.name || 'Klant'}
                      </span>
                      
                      <button 
                        onClick={() => setShowOrdersModal(true)}
                        className="p-2 hover:bg-white/20 rounded-full transition-colors flex items-center gap-2"
                        title="Mijn Bestellingen"
                      >
                        <Package size={20} />
                        <span className="sr-only">Bestellingen</span>
                      </button>

                      <button 
                        onClick={() => { logout(); }}
                        className="p-2 hover:bg-white/20 rounded-full transition-colors"
                        title="Uitloggen"
                      >
                        <LogOut size={20} />
                      </button>
                    </div>
                  );
                }

                // --- LOGGED OUT VIEW ---
                return (
                  <button 
                    key={index} 
                    onClick={() => setShowAuthModal(true)}
                    className="flex items-center gap-2 rounded-full p-2 hover:bg-white/20 transition-colors"
                  >
                    <User size={24} />
                    <span className="hidden lg:block font-medium">{item.label || 'Inloggen'}</span>
                  </button>
                );
              }
              return null;
            })}
          </div>

          {/* Mobile: Cart + Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            {actionLinks.find(item => item.type === 'cart') && <CartButton />}
            
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-full hover:bg-white/20 transition-colors"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed top-[88px] left-0 right-0 z-30 mx-4">
          <div 
            className="rounded-lg shadow-xl overflow-hidden animate-in slide-in-from-top-4 duration-200"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--on-surface)' }}
          >
            {/* Navigation Links */}
            <nav className="border-b" style={{ borderColor: 'var(--outline)' }}>
              <ul>
                {navLinks.map((item, index) => (
                  <li key={index}>
                    <Link 
                      href={item.href || '/'} 
                      className="block px-6 py-4 font-medium hover:bg-black/5 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Action Links (Mobile) */}
            <div className="p-4 border-t" style={{ borderColor: 'var(--outline)' }}>
              {actionLinks.map((item, index) => {
                if (item.type === 'login') {
                  
                  // --- MOBILE LOGGED IN ---
                  if (user) {
                    return (
                      <div key={index} className="space-y-2">
                        <div className="px-4 py-2 font-bold opacity-70">
                          Ingelogd als {user.name || user.email}
                        </div>
                        <button 
                          onClick={() => { setShowOrdersModal(true); setIsMobileMenuOpen(false); }}
                          className="flex w-full items-center gap-3 px-4 py-3 rounded-lg hover:bg-black/5 transition-colors"
                        >
                          <Package size={20} />
                          <span>Mijn Bestellingen</span>
                        </button>
                        <button 
                          onClick={() => { logout(); setIsMobileMenuOpen(false); }}
                          className="flex w-full items-center gap-3 px-4 py-3 rounded-lg hover:bg-black/5 transition-colors text-red-600"
                        >
                          <LogOut size={20} />
                          <span>Uitloggen</span>
                        </button>
                      </div>
                    );
                  }

                  // --- MOBILE LOGGED OUT ---
                  return (
                    <button 
                      key={index} 
                      onClick={() => { setShowAuthModal(true); setIsMobileMenuOpen(false); }}
                      className="flex w-full items-center gap-3 px-4 py-3 rounded-lg hover:bg-black/5 transition-colors"
                    >
                      <User size={20} />
                      <span className="font-medium">{item.label || 'Inloggen'}</span>
                    </button>
                  );
                }
                return null;
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Menu Backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/20 z-20"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* --- MODALS --- */}
      <AuthModal 
        isOpen={showAuthModal} 
        onClose={() => setShowAuthModal(false)} 
      />
      <OrdersModal 
        isOpen={showOrdersModal} 
        onClose={() => setShowOrdersModal(false)} 
      />
    </>
  );
}