import { Button } from "@/components/ui/button"; // From shadcn/ui
import Link from "next/link";

// Define the shape of the props based on your JSON
interface CtaProps {
  type: string;
  url: string;
  label: string;
  style?: "filled" | "elevated" | "filled-tonal" | "outlined" | "text" | "destructive" | "tertiary" | "link";
  cornerStyle?: "round" | "square" | "custom";
  size?: string;
  buttonType?: string;
}

interface HeroProps {
  headline: string;
  subheadline?: string;
  alignment?: 'center' | 'left' | 'right';
  cta?: CtaProps | CtaProps[] | null; // Accept both single object and array
}

export function Hero({ headline, subheadline, alignment = 'center', cta }: HeroProps) {
  const alignmentClass = {
    center: 'text-center',
    left: 'text-left',
    right: 'text-right',
  }[alignment];

  // Normalize cta to always work with the first CTA whether it's an object or array
  const ctaData = Array.isArray(cta) ? cta[0] : cta;

  return (
    <div className={`flex flex-col items-center gap-4 ${alignmentClass}`}>
      <h1 className="text-4xl md:text-6xl font-bold">{headline}</h1>
      {subheadline && <p className="text-lg text-muted-foreground">{subheadline}</p>}
      {ctaData && ctaData.url && (
        <div className="mt-6">
          <Button
            variant={ctaData.style || 'filled'}
            cornerStyle={ctaData.cornerStyle || 'custom'}
            asChild={!!ctaData.url}
          >
            {ctaData.url ? (
              <a href={ctaData.url}>{ctaData.label}</a>
            ) : (
              ctaData.label
            )}
          </Button>
        </div>
      )}
    </div>
  );
}