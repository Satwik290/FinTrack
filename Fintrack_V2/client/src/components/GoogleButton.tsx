'use client';
import { useRef } from 'react';
import Script from 'next/script';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type Gis = {
  accounts: { id: {
    initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void;
    renderButton: (el: HTMLElement, o: Record<string, string | number>) => void;
  } };
};

/* Google's own button. Renders nothing until a client ID is configured, so it is never a dead button. */
export function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  if (!CLIENT_ID) return null;
  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        // onReady also fires when the page is revisited and the script is already loaded.
        onReady={() => {
          const google = (window as unknown as { google: Gis }).google;
          if (!box.current) return;
          google.accounts.id.initialize({ client_id: CLIENT_ID, callback: (r) => onCredential(r.credential) });
          google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(box.current.offsetWidth, 400) });
        }}
      />
      <div ref={box} style={{ minHeight: 40, display: 'flex', justifyContent: 'center', colorScheme: 'light' }} />
    </>
  );
}
