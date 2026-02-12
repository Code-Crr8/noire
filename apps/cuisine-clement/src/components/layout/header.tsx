'use client';

// 👇 1. Added useEffect to imports
import { useMemo, useState, useEffect } from 'react';
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper';
import Link from 'next/link';
import Image from 'next/image';
import { User, Menu, X, Package, LogOut, Sun, Moon } from 'lucide-react'; 
import { CartButton } from './CartButton';
import { useAuth } from '@/providers/AuthProvider';
import { AuthModal } from '@/components/auth/AuthModal';
import { OrdersModal } from '@/components/layout/OrdersModal';
import { useTheme } from 'next-themes';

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
  
  // 👇 2. Theme Hooks
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const { user, logout } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOrdersModal, setShowOrdersModal] = useState(false);

  // 👇 3. Prevent Hydration Mismatch
  // We only render the toggle after the component has mounted on the client
  useEffect(() => {
    setMounted(true);
  }, []);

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
      {/* Backdrop */}
      <div 
        className="fixed top-0 left-0 right-0 h-4 z-40"
        style={{ backgroundColor: 'var(--md-sys-color-background)' }} 
      />
      
      <header
        className="container mx-auto mt-4 flex items-center justify-between rounded-xl p-2 shadow-md sticky top-4 z-40"
        style={{ 
          backgroundColor: 'var(--md-sys-color-primary)', 
          color: 'var(--md-sys-color-on-primary)' 
        }}
      >
        {/* Logo Section */}
        <Link href="/" className="flex items-center gap-0">
          <div 
            className="rounded-lg p-1 mx-2"
            style={{ backgroundColor: 'var(--md-sys-color-surface)', maxHeight: '60px' }} 
          >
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

        {/* Desktop Navigation */}
        <nav className="hidden md:block">
          <ul className="flex items-center gap-6">
            {navLinks.map((item, index) => (
              <li key={index}>
                <Link href={item.href || '/'} className="transition-opacity hover:opacity-80 font-medium text-sm lg:text-base">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Actions Section */}
        <div className="flex items-center gap-2 pr-2">
          {/* Desktop */}
          <div className="hidden md:flex items-center gap-4">
            
            {/* 👇 4. DESKTOP THEME TOGGLE */}
            {mounted && (
              <button
                onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
                aria-label="Toggle Theme"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun size={20} />
                ) : (
                  <Moon size={20} />
                )}
              </button>
            )}

            {actionLinks.map((item, index) => {
              if (item.type === 'cart') return <CartButton key={index} />;

              if (item.type === 'login') {
                if (user) {
                  return (
                    <div key={index} className="flex items-center gap-3">
                      <span className="text-sm font-medium opacity-90 hidden lg:block">
                        Hi, {user.name}
                      </span>
                      <button onClick={() => setShowOrdersModal(true)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                        <Package size={20} />
                      </button>
                      <button onClick={() => logout()} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                        <LogOut size={20} />
                      </button>
                    </div>
                  );
                }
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

          {/* Mobile */}
          <div className="flex md:hidden items-center gap-2">
            {actionLinks.find(item => item.type === 'cart') && <CartButton />}
            
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-full hover:bg-white/20 transition-colors"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed top-[88px] left-0 right-0 z-30 mx-4">
          <div 
            className="rounded-xl shadow-xl overflow-hidden"
            style={{ 
              backgroundColor: 'var(--md-sys-color-surface)', 
              color: 'var(--md-sys-color-on-surface)' 
            }}
          >
            <nav className="border-b" style={{ borderColor: 'var(--md-sys-color-outline-variant)' }}>
              <ul>
                {navLinks.map((item, index) => (
                  <li key={index}>
                    <Link 
                      href={item.href || '/'} 
                      className="block px-6 py-4 font-medium hover:bg-black/5"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="p-4">
               {/* 👇 5. MOBILE THEME TOGGLE */}
               {mounted && (
                <button
                  onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
                  className="flex w-full items-center gap-3 px-4 py-3 rounded-lg hover:bg-black/5 mb-2"
                >
                  {resolvedTheme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                  <span className="font-medium">
                    {resolvedTheme === 'dark' ? 'Lichte modus' : 'Donkere modus'}
                  </span>
                </button>
              )}

              {actionLinks.map((item, index) => {
                if (item.type === 'login') {
                  if (user) {
                    return (
                      <div key={index} className="space-y-2">
                        <div className="px-4 py-2 font-bold opacity-70">Hi, {user.name}</div>
                        <button onClick={() => { setShowOrdersModal(true); setIsMobileMenuOpen(false); }} className="flex w-full items-center gap-3 px-4 py-3 rounded-lg hover:bg-black/5">
                          <Package size={20} /> <span>Bestellingen</span>
                        </button>
                        <button onClick={() => { logout(); setIsMobileMenuOpen(false); }} className="flex w-full items-center gap-3 px-4 py-3 rounded-lg hover:bg-black/5 text-red-600">
                          <LogOut size={20} /> <span>Uitloggen</span>
                        </button>
                      </div>
                    );
                  }
                  return (
                    <button key={index} onClick={() => { setShowAuthModal(true); setIsMobileMenuOpen(false); }} className="flex w-full items-center gap-3 px-4 py-3 rounded-lg hover:bg-black/5">
                      <User size={20} /> <span className="font-medium">{item.label || 'Inloggen'}</span>
                    </button>
                  );
                }
                return null;
              })}
            </div>
          </div>
        </div>
      )}

      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-black/50 z-20" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      <OrdersModal isOpen={showOrdersModal} onClose={() => setShowOrdersModal(false)} />
    </>
  );
}