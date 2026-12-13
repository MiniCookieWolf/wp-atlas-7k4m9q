// Gallery references (C5.4): concept sheets, portraits and zone mood/layout boards, with a zoom/pan lightbox.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assetUrl } from '../../data/loader';
import type { GalleryRef } from './catalog';

function useRefs() {
  const [items, setItems] = useState<GalleryRef[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    fetch(assetUrl('gallery/refs.json'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { items: GalleryRef[] }) => live && setItems(d.items))
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, []);
  return { items, error };
}

function Lightbox({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: GalleryRef[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const item = items[index]!;
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const [info, setInfo] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; scale: number } | null>(null);
  const lastTap = useRef(0);

  const step = useCallback(
    (d: number) => onIndex((index + d + items.length) % items.length),
    [index, items.length, onIndex],
  );
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === '+' || e.key === '=') setView((v) => ({ ...v, scale: Math.min(8, v.scale * 1.25) }));
      else if (e.key === '-') setView((v) => ({ ...v, scale: Math.max(1, v.scale / 1.25) }));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose, step]);

  const clampScale = (s: number) => Math.min(8, Math.max(1, s));
  const twoPointers = () => {
    const [a, b] = [...pointers.current.values()];
    return [a!, b!] as const;
  };
  return (
    <div className="wpg-lightbox" role="dialog" aria-modal="true" aria-label={item.title}>
      <div
        className="wpg-lightbox-canvas"
        onWheel={(e) => {
          const s = clampScale(view.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
          setView((v) => (s === 1 ? { scale: 1, x: 0, y: 0 } : { ...v, scale: s }));
        }}
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size === 2) {
            const [a, b] = twoPointers();
            pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale: view.scale };
          }
          const now = performance.now();
          if (now - lastTap.current < 280)
            setView((v) => (v.scale > 1 ? { scale: 1, x: 0, y: 0 } : { ...v, scale: 2.5 }));
          lastTap.current = now;
        }}
        onPointerMove={(e) => {
          const prev = pointers.current.get(e.pointerId);
          if (!prev) return;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size === 2 && pinch.current) {
            const [a, b] = twoPointers();
            const s = clampScale(
              (pinch.current.scale * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.dist,
            );
            setView((v) => ({ ...v, scale: s }));
          } else if (view.scale > 1) {
            setView((v) => ({ ...v, x: v.x + e.clientX - prev.x, y: v.y + e.clientY - prev.y }));
          }
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          if (pointers.current.size < 2) pinch.current = null;
        }}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
      >
        <img
          src={assetUrl(item.src)}
          alt={item.title}
          draggable={false}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        />
      </div>
      <div className="wpg-lightbox-bar">
        <button type="button" onClick={() => step(-1)} aria-label="Previous image">
          ‹
        </button>
        <div className="wpg-lightbox-title">
          <strong>{item.title}</strong>
          <span>
            {item.groupTitle} · {index + 1}/{items.length}
          </span>
        </div>
        <button type="button" onClick={() => step(1)} aria-label="Next image">
          ›
        </button>
        <button
          type="button"
          onClick={() => setView((v) => ({ ...v, scale: clampScale(v.scale * 1.4) }))}
          aria-label="Zoom in"
        >
          ＋
        </button>
        <button
          type="button"
          onClick={() =>
            setView((v) =>
              clampScale(v.scale / 1.4) === 1 ? { scale: 1, x: 0, y: 0 } : { ...v, scale: v.scale / 1.4 },
            )
          }
          aria-label="Zoom out"
        >
          －
        </button>
        <button
          type="button"
          className={info ? 'is-on' : ''}
          onClick={() => setInfo((i) => !i)}
          aria-label="Details"
        >
          ⓘ
        </button>
        <button type="button" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>
      {info && (
        <div className="wpg-lightbox-info">
          <p>
            <strong>Tool:</strong> {item.tool ?? 'Unknown'}
            {item.generated && (
              <>
                {' '}
                · <strong>Made:</strong> {item.generated}
              </>
            )}
          </p>
          <p>
            <strong>Original:</strong> {item.width} × {item.height} (web copy)
          </p>
          {item.prompt ? (
            <pre>{item.prompt}</pre>
          ) : (
            <p className="wpg-muted">No prompt recorded for this image.</p>
          )}
        </div>
      )}
    </div>
  );
}

export function ReferenceGallery() {
  const { items, error } = useRefs();
  const [open, setOpen] = useState<number | null>(null);
  const [group, setGroup] = useState<string>('all');
  const groups = useMemo(
    () => [...new Map((items ?? []).map((i) => [i.group, i.groupTitle])).entries()],
    [items],
  );
  const shown = useMemo(
    () => (items ?? []).filter((i) => group === 'all' || i.group === group),
    [items, group],
  );

  if (error)
    return (
      <p className="wpg-empty">Reference art could not be loaded. Check your connection and try again.</p>
    );
  if (!items) return <p className="wpg-empty">Loading references…</p>;
  return (
    <div className="wpg-refs">
      <div className="wpg-chips" role="tablist" aria-label="Reference groups">
        <button
          type="button"
          className={`wpg-chip${group === 'all' ? ' is-active' : ''}`}
          onClick={() => setGroup('all')}
        >
          All ({items.length})
        </button>
        {groups.map(([id, title]) => (
          <button
            key={id}
            type="button"
            className={`wpg-chip${group === id ? ' is-active' : ''}`}
            onClick={() => setGroup(id)}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="wpg-grid">
        {shown.map((item, i) => (
          <button key={item.id} type="button" className="wpg-tile" onClick={() => setOpen(i)}>
            <img src={assetUrl(item.thumb)} alt="" loading="lazy" />
            <span>{item.title}</span>
          </button>
        ))}
      </div>
      {open !== null && shown[open] && (
        <Lightbox key={open} items={shown} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
