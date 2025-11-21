'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';

interface BreadcrumbBlockProps {
  color?: string;
  currentPageTitle?: string;
}

export function BreadcrumbBlock({ color = 'text-gray-900', currentPageTitle }: BreadcrumbBlockProps) {
  const pathname = usePathname();
  
  // Don't show breadcrumbs on home page
  if (pathname === '/') return null;

  // Split path into segments
  const segments = pathname.split('/').filter(item => item !== '');

  return (
    <nav aria-label="Breadcrumb" className={`w-full py-2 ${color}`}>
      <ol className="flex items-center space-x-2 text-sm font-medium">
        
        {/* Home Link */}
        <li>
          <Link 
            href="/" 
            className="flex items-center hover:underline opacity-80 hover:opacity-100 transition-opacity"
          >
            <Home className="w-4 h-4 mr-1" />
            Home
          </Link>
        </li>

        {/* Intermediate Segments (if any) */}
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1;
          
          // Construct URL for this segment
          const href = `/${segments.slice(0, index + 1).join('/')}`;

          // Capitalize for display (fallback if not last)
          const label = segment.charAt(0).toUpperCase() + segment.slice(1);

          return (
            <li key={href} className="flex items-center">
              <ChevronRight className="w-4 h-4 mx-1 opacity-50" />
              
              {isLast ? (
                <span className="opacity-100 font-bold" aria-current="page">
                  {currentPageTitle || label}
                </span>
              ) : (
                <Link 
                  href={href} 
                  className="hover:underline opacity-80 hover:opacity-100 transition-opacity"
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