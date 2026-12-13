import { useEffect, useRef, useState } from 'react';
import { useSession } from '../../state';
import './gravity.css';

export function GravityControl() {
  const gravity = useSession((s) => s.gravityOn);
  const follow = useSession((s) => s.naturalTransit);
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (open && e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', escape, true);
    return () => {
      cancel();
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);
  return (
    <div className="wp-drop" ref={root}>
      <button
        type="button"
        aria-label="Gravity"
        aria-pressed={gravity}
        aria-expanded={open}
        title="Tap to toggle gravity · Hold for natural peristalsis path"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          held.current = false;
          cancel();
          timer.current = window.setTimeout(() => {
            held.current = true;
            setOpen(true);
          }, 460);
        }}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        onContextMenu={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        onClick={(e) => {
          if (e.detail && held.current) {
            held.current = false;
            return;
          }
          setOpen(false);
          useSession.getState().toggleGravity();
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="24"
          height="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 2v6m4-5v2m8-3v5m4-3v6M12 15v6m-4-3 4 4 4-4" />
          <circle cx="12" cy="10" r="4" fill="currentColor" />
        </svg>
      </button>
      {gravity && <span role="status">Gravity on</span>}
      {open && (
        <div className="wp-drop-menu">
          <strong>Anti-gravity {gravity ? 'off' : 'on'}</strong>
          <label>
            <input type="checkbox" checked={follow} onChange={() => useSession.getState().toggleTransit()} />{' '}
            Natural peristalsis path
          </label>
          <small>
            {follow
              ? 'With gravity on, swallows and contractions carry you toward the exit.'
              : 'With gravity on, the ship falls freely.'}
          </small>
        </div>
      )}
    </div>
  );
}
