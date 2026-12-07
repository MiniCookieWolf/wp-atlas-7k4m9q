import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSession } from '../../state';

const RADIUS = 52;
const KNOB_SIZE = 46;

export function VirtualJoystick() {
  const setInput = useSession((s) => s.setInput);
  const activePointer = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      setInput({ move: { x: 0, y: 0 } });
    };
  }, [setInput]);

  const updateFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const effRadius = Math.max(12, rect.width / 2);
    let x = (e.clientX - (rect.left + rect.width / 2)) / effRadius;
    let y = (e.clientY - (rect.top + rect.height / 2)) / effRadius;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    setKnob({ x, y });
    // Screen-up (negative clientY delta) maps to forward (+1).
    setInput({ move: { x, y: -y } });
  };

  const reset = () => {
    activePointer.current = null;
    setDragging(false);
    setKnob({ x: 0, y: 0 });
    setInput({ move: { x: 0, y: 0 } });
  };

  return (
    <div
      role="application"
      aria-label="Flight movement joystick"
      className="wp-hud-interactive wp-hud-joystick"
      onPointerDown={(e) => {
        if (activePointer.current !== null) return;
        activePointer.current = e.pointerId;
        setDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* ignore if pointer already ended */
        }
        updateFromPointer(e);
      }}
      onPointerMove={(e) => {
        if (activePointer.current === e.pointerId) updateFromPointer(e);
      }}
      onPointerUp={(e) => {
        if (activePointer.current === e.pointerId) reset();
      }}
      onPointerCancel={(e) => {
        if (activePointer.current === e.pointerId) reset();
      }}
      style={{
        width: RADIUS * 2,
        height: RADIUS * 2,
        borderRadius: '50%',
        background: 'rgba(24, 33, 48, 0.55)',
        border: '2px solid rgba(196, 131, 62, 0.55)',
        backdropFilter: 'blur(6px)',
        touchAction: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          borderRadius: '50%',
          background: dragging ? 'var(--wp-accent-primary)' : 'rgba(244, 241, 234, 0.85)',
          border: '2px solid #fff7e8',
          boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
          left: RADIUS - KNOB_SIZE / 2 + knob.x * (RADIUS - 8),
          top: RADIUS - KNOB_SIZE / 2 + knob.y * (RADIUS - 8),
          pointerEvents: 'none',
          transition: dragging ? 'none' : 'left 0.12s ease, top 0.12s ease',
        }}
      />
    </div>
  );
}
