'use client';

import Link from 'next/link';

interface CtaProps {
  type: string;
  url: string;
  label: string;
  style?: "filled" | "elevated" | "filled-tonal" | "outlined" | "text";
  cornerStyle?: "round" | "square" | "custom";
}

interface HeroProps {
  headline: string;
  subheadline?: string;
  alignment?: 'center' | 'left' | 'right';
  cta?: CtaProps | CtaProps[] | null;
}

export function Hero({ headline, subheadline, alignment = 'center', cta }: HeroProps) {
  
  // 1. ROBUST ALIGNMENT LOGIC
  // We explicitly define the map and handle invalid/missing props
  const alignMap = {
    center: 'items-center text-center',
    left: 'items-start text-left',
    right: 'items-end text-right',
  };

  // Fallback to 'center' if the prop is weird/empty
  const alignClass = alignMap[alignment] || alignMap.center;

  const ctaData = Array.isArray(cta) ? cta[0] : cta;

  const getButtonStyle = (style?: string) => {
    const base = { cursor: 'pointer' };
    switch(style) {
      case 'outlined':
        return { ...base, backgroundColor: 'transparent', color: 'var(--md-sys-color-primary)', border: '1px solid var(--md-sys-color-outline)' };
      case 'text':
        return { ...base, backgroundColor: 'transparent', color: 'var(--md-sys-color-primary)' };
      case 'filled-tonal':
        return { ...base, backgroundColor: 'var(--md-sys-color-secondary-container)', color: 'var(--md-sys-color-on-secondary-container)' };
      case 'elevated':
        return { ...base, backgroundColor: 'var(--md-sys-color-surface-container-low)', color: 'var(--md-sys-color-primary)', boxShadow: '0 1px 2px rgba(0,0,0,0.3)' };
      case 'filled':
      default:
        return { ...base, backgroundColor: 'var(--md-sys-color-primary)', color: 'var(--md-sys-color-on-primary)' };
    }
  };

  return (
    <div className={`w-full   flex flex-col gap-6 ${alignClass}`}>
      
      {/* Headline */}
      <h1 
        className="text-4xl md:text-6xl font-bold leading-tight max-w-4xl"
        style={{ color: 'var(--md-sys-color-on-surface)' }}
      >
        {headline}
      </h1>

      {/* Subheadline */}
      {subheadline && (
        <p 
          className="text-lg md:text-xl max-w-2xl leading-relaxed opacity-90"
          style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
        >
          {subheadline}
        </p>
      )}

      {/* CTA Button */}
      {ctaData && ctaData.url && (
        <div className="mt-2">
          <Link 
            href={ctaData.url}
            className="inline-flex items-center justify-center px-8 py-3 rounded-full font-bold text-lg transition-all hover:opacity-90 hover:shadow-lg active:scale-95"
            style={getButtonStyle(ctaData.style)}
          >
            {ctaData.label}
          </Link>
        </div>
      )}
    </div>
  );
}