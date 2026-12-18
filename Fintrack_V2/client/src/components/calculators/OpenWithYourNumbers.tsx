'use client';
import { useSyncExternalStore } from 'react';
import Link from 'next/link';

const noop = () => () => {};
const hasToken = () => {
  try {
    return !!localStorage.getItem('fintrack_token');
  } catch {
    return false; // storage blocked (privacy mode, embedded frames)
  }
};

/** Shown only to signed-in visitors; server snapshot is false so HTML is the same for everyone. */
export default function OpenWithYourNumbers({ slug }: { slug: string }) {
  const signedIn = useSyncExternalStore(noop, hasToken, () => false);
  if (!signedIn) return null;
  return (
    <p className="ft-pub-cta">
      <Link href={`/tools/${slug}`}>Open with your own numbers</Link>
    </p>
  );
}
