'use client';

import { useState, useEffect, useMemo } from 'react';
import { blurhashToDataUrl } from '../../lib/blurhash';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, User } from 'lucide-react';

// Simplified NavLink type from pagedata
interface NavLink {
  label: string;
  href: string;
}

// Simplified Logo type from pagedata
interface Logo {
  url: string;
  blurhash?: string;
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
  // Generate blurhash data URL synchronously using useMemo
  const blurDataURL = useMemo(() => {
    if (typeof window !== 'undefined' && logo?.blurhash) {
      try {
        return blurhashToDataUrl(logo.blurhash, 181, 50);
      } catch (error) {
        console.warn('Failed to generate blurhash:', error);
        return '';
      }
    }
    return '';
  }, [logo?.blurhash]);

  return (
    <header
      className="container mx-auto mt-4 flex items-center justify-between rounded p-1 shadow-lg"
      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-foreground)' } as React.CSSProperties}
    >
      {/* 1. Logo Section */}
      <Link href="/" className="flex items-center gap-0">
        {logo ? (
          <Image 
            src={`http://localhost:3000${logo.url}`} 
            alt="Logo" 
            width={181} 
            height={60} 
            placeholder={blurDataURL ? "blur" : "empty"}
            blurDataURL={blurDataURL || undefined}
            priority // Add priority for faster loading
            style={{ maxHeight: '90px', objectFit: 'contain', marginTop: '-20px' }}
          />
        ) : (
          <Image 
            src="/iconlogo.svg" 
            alt="Crr8 Logo" 
            width={181} 
            height={60}
            priority
            style={{ maxHeight: '90px', objectFit: 'contain', marginTop: '-20px' }}
          />
        )}
      </Link>

      {/* 2. Navigation Links */}
      <nav className="hidden md:block">
        <ul className="flex items-center gap-6">
          {navigation.map((item, index) => (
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
        <Link href="/cart" className="relative rounded-full p-2 hover:bg-white/20">
          <ShoppingCart size={24} />
          {cartItemCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
              {cartItemCount}
            </span>
          )}
        </Link>
        <Link href="/login" className="flex items-center gap-2 rounded-full p-2 hover:bg-white/20">
          <User size={24} />
          <span className="hidden lg:block">Login</span>
        </Link>
      </div>
    </header>
  );
}