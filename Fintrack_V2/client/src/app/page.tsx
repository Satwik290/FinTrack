'use client';

import LandingPage from '@/components/landing/finlanding';

// The landing page owns its <main> and takes its colours from the theme tokens in globals.css.
export default function HomePage() {
  return (
    <div className="overflow-x-hidden">
      <LandingPage />
    </div>
  );
}
