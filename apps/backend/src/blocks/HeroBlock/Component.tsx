import React from 'react';
import { Hero } from '../../../../frontend/src/components/blocks/Hero';

interface CtaJson {
  type: string;
  url: string;
  label: string;
  style: string;
  size: string;
  cornerStyle: 'round' | 'square' | 'custom';
  buttonType: string;
}

interface HeroBlockBackendProps {
  headline: string;
  subheadline: string;
  alignment: 'left' | 'center' | 'right';
  cta: CtaJson;
}

export const HeroBlock: React.FC<HeroBlockBackendProps> = ({ headline, subheadline, alignment, cta }) => {
  const frontendCta = cta ? [{
    type: cta.type,
    url: cta.url,
    label: cta.label,
    style: cta.style,
    cornerStyle: cta.cornerStyle,
  }] : [];

  return (
    <Hero
      headline={headline}
      subheadline={subheadline}
      alignment={alignment}
      cta={frontendCta}
    />
  );
};
