import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy Policy — FinTrack', description: 'What FinTrack stores and what AI models can see.', alternates: { canonical: '/privacy' } };

// Draft: states only what the app does today. Needs legal review before launch.
export default function PrivacyPage() {
  return (
    <article>
      <h1>Privacy Policy</h1>
      <h2>What we store</h2>
      <p>Your email address, a hashed form of your password, and the financial records you add. Your browser keeps a sign-in token so you stay logged in. If you sign in with Google, we receive your email address from Google.</p>
      <h2>AI features</h2>
      <p>AI models are off until you switch them on. When on, they receive a short summary without your name, account numbers, payees or documents.</p>
    </article>
  );
}
