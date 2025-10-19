'use client';

import { useMemo } from 'react';
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, User } from 'lucide-react';

// Updated NavLink type to include a 'type' property
interface NavLink {
  label: string;
  href: string;
  type: 'link' | 'cart' | 'login';
}

// Simplified Logo type from pagedata
interface Logo {
  url: string;
  thumbhash?: string;
}

interface HeaderProps {
  navigation?: NavLink[];
  logo?: Logo;
  cartItemCount?: number;
}

export function Header({
  navigation = [],
  logo,
  cartItemCount = 0,
}: HeaderProps) {
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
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
    <header
      className="container mx-auto mt-4 flex items-center justify-between rounded p-1 shadow-lg"
      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' } as React.CSSProperties}
    >
      {/* 1. Logo Section */}
      <Link href="/" className="flex items-center gap-0">
        <div style={{ backgroundColor: 'var(--surface)',maxHeight: '60px' }} className="rounded p-1 m-2 ">
          {logo && logo.url ? (
            <Image 
              src={logo.url.startsWith('http') ? logo.url : new URL(logo.url, backendOrigin).href} 
              alt="Logo" 
              width={100} 
              height={60} 
              placeholder={dataUrl ? "blur" : "empty"}
              blurDataURL={dataUrl || undefined}
              priority // Add priority for faster loading
              style={{ maxHeight: '100px', objectFit: 'contain', marginTop: '-18px' }}
            />
          ) : (
            <Image 
              src="/iconlogo.svg" 
              alt="Crr8 Logo" 
              width={100} 
              height={80}
              priority
              style={{ maxHeight: '100px', objectFit: 'contain', marginTop: '-18px' }}
            />
          )}
        </div>
      </Link>

      {/* 2. Navigation Links */}
      <nav className="hidden md:block">
        <ul className="flex items-center gap-6">
          {navLinks.map((item, index) => (
            <li key={index}>
              <Link href={item.href || '/'} className="transition-opacity hover:opacity-80">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* 3. Actions Section */}
      <div className="flex items-center gap-4">
        {actionLinks.map((item, index) => {
          if (item.type === 'cart') {
            return (
              <Link key={index} href={item.href} className="relative rounded-full p-2 hover:bg-white/20">
                <ShoppingCart size={24} />
                {cartItemCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                    {cartItemCount}
                  </span>
                )}
              </Link>
            );
          }
          if (item.type === 'login') {
            return (
              <Link key={index} href={item.href} className="flex items-center gap-2 rounded-full p-2 hover:bg-white/20">
                <User size={24} />
                <span className="hidden lg:block">{item.label}</span>
              </Link>
            );
          }
          return null;
        })}
      </div>
    </header>
  );
}