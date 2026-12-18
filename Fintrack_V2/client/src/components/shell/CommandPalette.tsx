'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, CornerDownLeft } from 'lucide-react';
import { usePaletteStore } from '@/store/usePaletteStore';
import { paletteEntries, NAV_ITEMS, SETTINGS_ITEM, type PaletteEntry } from '@/lib/nav/items';
import { ICONS } from './nav';

/** One palette for the whole app: Ctrl/⌘ + K, the desktop pill and the phone search icon all open it. */
export function CommandPalette() {
  const open = usePaletteStore((s) => s.open);
  const toggle = usePaletteStore((s) => s.toggle);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  return open ? <PaletteDialog /> : null;
}

function PaletteDialog() {
  const close = usePaletteStore((s) => s.closePalette);
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const uid = useId();
  const entries = useMemo(() => paletteEntries(query), [query]);
  const current = Math.min(active, entries.length - 1);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => before?.focus?.();
  }, []);

  const go = (e: PaletteEntry) => {
    close();
    // A query-only router.push on the same page doesn't navigate; Next syncs native history calls instead.
    if (e.kind === 'search' && pathname.startsWith('/transactions')) window.history.pushState(null, '', e.href);
    else router.push(e.href);
  };

  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (ev.nativeEvent.isComposing) return; // Enter confirms IME text; it must not navigate
    if (ev.key === 'Tab') ev.preventDefault(); // the input is the only control; keep focus inside the dialog
    else if (ev.key === 'Escape') { ev.preventDefault(); close(); }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); setActive((current + 1) % entries.length); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive((current - 1 + entries.length) % entries.length); }
    else if (ev.key === 'Enter' && entries[current]) { ev.preventDefault(); go(entries[current]); }
  };

  const iconFor = (e: PaletteEntry) => {
    const item = [...NAV_ITEMS, SETTINGS_ITEM].find((n) => n.href === e.href);
    const Icon = item ? ICONS[item.icon] : Search;
    return <Icon size={17} aria-hidden />;
  };

  return (
    <>
      <div className="ft-sheet-scrim ft-pal-scrim" onClick={close} aria-hidden />
      <div className="ft-pal" role="dialog" aria-modal="true" aria-label="Search and jump to a page" onKeyDown={onKeyDown}>
        <div className="ft-pal-field">
          <Search size={18} aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            placeholder="Search payments or jump to a page…"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${uid}-list`}
            aria-activedescendant={entries[current] ? `${uid}-${current}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            maxLength={120}
          />
          <kbd className="ft-kbd">Esc</kbd>
        </div>
        <ul className="ft-pal-list" id={`${uid}-list`} role="listbox" aria-label="Results">
          {entries.map((e, i) => (
            <li
              key={e.id}
              id={`${uid}-${i}`}
              role="option"
              aria-selected={i === current}
              className={`ft-pal-row${i === current ? ' is-active' : ''}`}
              onMouseMove={() => setActive(i)}
              onClick={() => go(e)}
            >
              <span className="ft-pal-icon">{iconFor(e)}</span>
              <span className="ft-pal-text">
                <span className="ft-pal-label">{e.label}</span>
                <span className="ft-pal-hint">{e.hint}</span>
              </span>
              {i === current && <CornerDownLeft size={15} aria-hidden />}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
