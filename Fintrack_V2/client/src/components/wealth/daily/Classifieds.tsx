import type { Ad } from '@/lib/wealth/edition';

export function Classifieds({ ads, max }: { ads: Ad[]; max: number }) {
  const shown = ads.slice(0, max);
  if (!shown.length) return null;
  return (
    <section className="wp-ads" aria-label="Classifieds">
      <h6>Classifieds</h6>
      {shown.map((a) => (
        <div className="wp-ad" key={a.tag}><b>{a.tag}</b><em>{a.title}</em>{a.body}</div>
      ))}
    </section>
  );
}
