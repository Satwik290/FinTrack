/** Card-shaped placeholders that match the dashboard layout while data loads. */
export function DashboardSkeleton() {
  const block = (h: number, cls = '') => <div className={`skeleton ${cls}`} style={{ height: h, borderRadius: 24 }} />;
  return (
    <div className="ft-dash" aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton" style={{ height: 40, width: '45%', borderRadius: 14 }} />
      {block(300, 'ft-skel-hero')}
      <div className="ft-row ft-row-3">{block(300)}{block(300)}{block(300)}</div>
      <div className="ft-row ft-row-2">{block(320)}{block(320)}</div>
    </div>
  );
}
