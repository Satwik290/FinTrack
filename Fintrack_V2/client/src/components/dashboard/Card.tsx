import type { ReactNode, CSSProperties } from 'react';

export function Card({ title, aside, children, className = '', style }: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <section className={`ft-card ${className}`} style={style}>
      {(title || aside) && (
        <header className="ft-card-head">
          {title && <h2 className="ft-card-title">{title}</h2>}
          {aside && <span className="ft-card-aside">{aside}</span>}
        </header>
      )}
      {children}
    </section>
  );
}
