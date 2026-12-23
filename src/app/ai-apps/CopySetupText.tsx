'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { COPY_PROMPT_EVENT, trackEvent } from '@/lib/analytics';

/** Copies `text`, and says so. `target` tells the address and the setup text apart in GA4. */
export function CopySetupText({
  text,
  label,
  target,
  medium,
  campaign,
  variant = 'default',
}: {
  text: string;
  label: string;
  target: string;
  medium: string;
  campaign: string;
  variant?: 'default' | 'outline';
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
      trackEvent(COPY_PROMPT_EVENT, { campaign, medium, target });
    } catch {
      // The text is on the page and selects in one click, so point there.
      setState('failed');
    }
    window.setTimeout(() => setState('idle'), 2500);
  };

  const Icon = state === 'copied' ? Check : Copy;

  return (
    <Button
      type="button"
      onClick={handleCopy}
      variant={variant}
      size="lg"
      className={
        variant === 'outline'
          ? 'rounded-full px-6 border-foreground/20 hover:bg-foreground/5 cursor-pointer'
          : 'rounded-full px-8 py-6 text-lg font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer'
      }
    >
      <Icon className="mr-2 w-5 h-5" aria-hidden="true" />
      <span aria-live="polite">
        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select the text and copy it' : label}
      </span>
    </Button>
  );
}
