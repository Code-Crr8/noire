'use client';

import { useCookieConsent } from '@/components/analytics/CookieConsentProvider';

interface FooterBlockProps {
  headline?: string;
  text?: string;
  privacyLabel?: string;
  showPrivacyLink?: boolean;
}

export function FooterBlock({
  headline = 'Footer',
  text = 'Plaats hier aanvullende informatie over je winkel, contactgegevens of gebruikersvoorkeuren.',
  privacyLabel = 'Privacy instellingen',
  showPrivacyLink = true,
}: FooterBlockProps) {
  const { openConsentSettings } = useCookieConsent();

  return (
    <footer className="w-full py-10 border-t border-outline-variant" style={{ backgroundColor: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)' }}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold mb-3">{headline}</h2>
            <p className="text-sm leading-7 opacity-90">{text}</p>
          </div>

          {showPrivacyLink && (
            <div className="flex items-end justify-end">
              <button
                onClick={openConsentSettings}
                className="rounded-full border border-outline px-4 py-2 text-sm font-semibold transition hover:bg-surface-variant"
              >
                {privacyLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
