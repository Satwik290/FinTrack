import { KINDS, type AddKind } from './AddSheet';

/** The whole page for someone who has added nothing yet. */
export function Welcome({ onAdd }: { onAdd: (k: AddKind) => void }) {
  return (
    <section className="wg-glow wg-welcome">
      <h2>Add the first thing you own</h2>
      <p>Your net worth, loans and cover appear here as you add them.</p>
      <div className="wg-kinds">{KINDS.map(([k, l]) => <button key={k} type="button" className="wg-btn is-pale" onClick={() => onAdd(k)}>{l}</button>)}</div>
    </section>
  );
}

export function GlowSkeleton() {
  return (
    <div className="wg" aria-busy="true" aria-label="Loading your wealth">
      <div className="wg-title"><h1>Wealth</h1></div>
      <div className="wg-grid" aria-hidden>
        <div className="wg-tiles">{[0, 1, 2, 3].map((i) => <div key={i} className="wg-card wg-tile wg-skel" />)}</div>
        <div className="wg-card wg-worth wg-skel" /><div className="wg-aside wg-skel" /><div className="wg-card wg-list wg-skel" />
      </div>
    </div>
  );
}
