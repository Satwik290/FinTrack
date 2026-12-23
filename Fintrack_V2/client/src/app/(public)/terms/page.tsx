import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Terms of Use — FinTrack', description: 'Terms for using FinTrack.', alternates: { canonical: '/terms' } };

// Draft: needs legal review before launch.
export default function TermsPage() {
  return (
    <article>
      <h1>Terms of Use</h1>
      <p>FinTrack is a tool for tracking your own money. Its figures are estimates, not financial, tax or legal advice. Confirm important decisions with a qualified professional.</p>
      <p>You are responsible for the data you enter and for keeping your password private. The service is provided as is and may change.</p>
    </article>
  );
}
