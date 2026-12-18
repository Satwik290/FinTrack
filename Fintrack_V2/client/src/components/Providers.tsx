'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';
import { PageLoader } from './dashboard/components/loader';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 2, retry: 1 },
  },
});

/** ThemeSyncer — the single place that applies the theme to <html>. */
function ThemeSyncer() {
  const isDarkMode = useAppStore((s) => s.isDarkMode);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);
  return null;
}

function AppBootstrap({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 600);
    return () => clearTimeout(t);
  }, []);

  // Public SEO pages render at once: no loader, no opacity-0 wrapper (keeps LCP and crawlers happy).
  if (pathname?.startsWith('/calculators')) return <>{children}</>;

  return (
    <>
      <AnimatePresence>
        {!ready && <PageLoader key="loader" />}
      </AnimatePresence>
      <div style={{ opacity: ready ? 1 : 0, transition: 'opacity 0.3s ease' }}>
        {children}
      </div>
    </>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Single source of truth for the theme */}
      <ThemeSyncer />
      <AppBootstrap>
        {children}
      </AppBootstrap>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            fontSize: '14px',
            fontFamily: 'var(--font-sans), sans-serif',
            boxShadow: 'var(--shadow-md)',
          },
        }}
      />
    </QueryClientProvider>
  );
}