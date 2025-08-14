
// components/layout/Header.tsx
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, User } from 'lucide-react';
import { useEffect, useState } from 'react';

// Define the types for the header data
interface NavLink {
  type: 'custom' | 'reference';
  newTab?: boolean;
  url?: string;
  label: string;
  reference?: {
    value: string | { id: string };
    relationTo: string;
  };
}

interface NavItem {
  id: string;
  blockName: string;
  blockType: 'link' | 'cartIcon' | 'loginButton';
  link?: NavLink;
  href?: string;
  label?: string;
}

interface HeaderData {
  id: number;
  navItems: NavItem[];
  updatedAt: string;
  createdAt: string;
  globalType: 'header';
}

const defaultNavItems: NavItem[] = [
    { id: '1', blockName: 'Home', blockType: 'link', link: { type: 'custom', url: '/', label: 'Home' } },
    { id: '2', blockName: 'Catering', blockType: 'link', link: { type: 'custom', url: '/catering', label: 'Catering' } },
    { id: '3', blockName: 'Afhalen', blockType: 'link', link: { type: 'custom', url: '/afhalen', label: 'Afhalen' } },
    { id: '4', blockName: 'In de winkel', blockType: 'link', link: { type: 'custom', url: '/in-de-winkel', label: 'In de winkel' } },
    { id: '5', blockName: 'About us', blockType: 'link', link: { type: 'custom', url: '/over-ons', label: 'About us' } },
];


interface HeaderProps {
  primaryColor?: string;
  primaryForegroundColor?: string;
  cartItemCount?: number;
}

export function Header({
  primaryColor,
  primaryForegroundColor,
  cartItemCount = 0,
}: HeaderProps) {
  const [headerData, setHeaderData] = useState<HeaderData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHeaderData = async () => {
      try {
        const lastModified = localStorage.getItem('headerLastModified');
        const cachedHeader = localStorage.getItem('headerData');
        
        const headers: HeadersInit = {};
        if (lastModified) {
          headers['If-Modified-Since'] = lastModified;
        }

        const response = await fetch('/api/globals/header', { headers });

        if (response.status === 304) {
          if (cachedHeader) {
            setHeaderData(JSON.parse(cachedHeader));
          }
          setLoading(false);
          return;
        }

        if (response.ok) {
          const data: HeaderData = await response.json();
          setHeaderData(data);
          localStorage.setItem('headerData', JSON.stringify(data));
          localStorage.setItem('headerLastModified', data.updatedAt);
        }
      } catch (error) {
        console.error('Failed to fetch header data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchHeaderData();
  }, []);
  
  const navItemsToRender = headerData ? headerData.navItems : defaultNavItems;

  const dynamicStyles =
    primaryColor && primaryForegroundColor
      ? ({
          '--primary': primaryColor,
          '--primary-foreground': primaryForegroundColor,
        } as React.CSSProperties)
      : {};

  return (
    <header
      style={dynamicStyles}
      className="container mx-auto mt-4 flex items-center justify-between rounded bg-primary p-1 text-primary-foreground shadow-lg"
    >
      {/* 1. Logo Section */}
      <Link href="/" className="flex items-center gap-0">
        <Image src="/iconlogo.svg" alt="Crr8 Logo" width={181} height={50} />
      
      </Link>

      {/* 2. Navigation Links */}
      <nav className="hidden md:block">
        <ul className={`flex items-center gap-6 ${loading ? 'blur-sm' : ''}`}>
            {navItemsToRender.map((item) => {
                 if (item.blockType === 'link' && item.link) {
                    return (
                        <li key={item.id}>
                            <Link href={item.link.url || '/'} className="transition-opacity hover:opacity-80">
                                {item.link.label}
                            </Link>
                        </li>
                    );
                }
                return null
            })}
        </ul>
      </nav>

      {/* 3. Actions Section */}
      <div className={`flex items-center gap-4 ${loading ? 'blur-sm' : ''}`}>
        {navItemsToRender.find(item => item.blockType === 'cartIcon') && (
            <Link href="/cart" className="relative rounded-full p-2 hover:bg-white/20">
                <ShoppingCart size={24} />
                {cartItemCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                    {cartItemCount}
                </span>
                )}
            </Link>
        )}
         {navItemsToRender.find(item => item.blockType === 'loginButton') && (
            <Link href="/login" className="flex items-center gap-2 rounded-full p-2 hover:bg-white/20">
                <User size={24} />
                <span className="hidden lg:block">Login</span>
            </Link>
        )}
      </div>
    </header>
  );
}
