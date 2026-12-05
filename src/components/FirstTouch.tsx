'use client';

import { useEffect } from 'react';
import { captureTouch } from '@/lib/firstTouch';

/**
 * Stores where the visitor came from in a first-party cookie on .exit1.dev
 * (see src/lib/firstTouch.ts). Runs once per full page load, which is the only
 * time the referrer and utm tags of the entry are visible.
 */
export default function FirstTouch() {
  useEffect(() => {
    captureTouch();
  }, []);
  return null;
}
