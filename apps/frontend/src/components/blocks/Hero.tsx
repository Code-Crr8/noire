import { Button } from "@/components/ui/button"; // From shadcn/ui
import Link from "next/link";

// Define the shape of the props based on your JSON
interface CtaProps {
  type: string;
  url: string;
  label: string;
  style?: "primary" | "secondary" | "outline" | "tertiary";
}

interface HeroProps {
  headline: string;
  subheadline?: string;
  alignment?: 'center' | 'left' | 'right';
  cta?: CtaProps[] | null; // Changed to array
}

export function Hero({ headline, subheadline, alignment = 'center', cta }: HeroProps) {
  const alignmentClass = {
    center: 'text-center',
    left: 'text-left',
    right: 'text-right',
  }[alignment];

  return (
    <div className={`flex flex-col items-center gap-4 ${alignmentClass}`}>
      <h1 className="text-4xl md:text-6xl font-bold">{headline}</h1>
      {subheadline && <p className="text-lg text-muted-foreground">{subheadline}</p>}
      {cta && cta.length > 0 && cta[0].url && ( // Check if cta is an array and has at least one element with a URL
        <div className="mt-6">
        <Button 
        variant="default" // Assuming a default variant for now, will need to confirm actual variants
        asChild={!!cta[0].url} // Use cta[0].url
      >
        {cta[0].url ? ( // Use cta[0].url
          <a href={cta[0].url}>{cta[0].label}</a>
        ) : (
          cta[0].label // Use cta[0].label
        )}
      </Button>
        </div>
      )}
    </div>
  );
}
