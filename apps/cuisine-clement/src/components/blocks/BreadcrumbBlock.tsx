'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbBlockProps {
  currentPageTitle?: string;
}

export function BreadcrumbBlock({ currentPageTitle }: BreadcrumbBlockProps) {
  const pathname = usePathname();
  
  if (pathname === '/') return null;

  const segments = pathname.split('/').filter(item => item !== '');

  return (
    <nav aria-label="Breadcrumb" className="w-full py-4">
      <ol className="flex items-center space-x-2 text-sm">
        
        {/* Home Link */}
        <li>
          <Link 
            href="/" 
            className="flex items-center hover:underline transition-opacity font-medium"
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            <Home className="w-4 h-4 mr-1" />
            Home
          </Link>
        </li>

        {/* Segments */}
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;
          const href = `/${segments.slice(0, index + 1).join('/')}`;
          const label = segment.charAt(0).toUpperCase() + segment.slice(1);

          return (
            <li key={href} className="flex items-center">
              {/* Separator */}
              <ChevronRight 
                className="w-4 h-4 mx-1" 
                style={{ color: 'var(--md-sys-color-outline)' }} 
              />
              
              {isLast ? (
                // Active Page (High Emphasis)
                <span 
                  className="font-bold" 
                  aria-current="page"
                  style={{ color: 'var(--md-sys-color-on-surface)' }}
                >
                  {currentPageTitle || label}
                </span>
              ) : (
                // Inactive Link (Medium Emphasis)
                <Link 
                  href={href} 
                  className="hover:underline transition-opacity font-medium"
                  style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                >
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}