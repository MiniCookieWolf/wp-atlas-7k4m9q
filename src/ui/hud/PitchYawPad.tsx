import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSession } from '../../state';

export function PitchYawPad() {
  const setInput = useSession((s) => s.setInput);
  const autopilotActive = useSession((s) => s.autopilot?.phase === 'flying');
  const activePointer = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      setInput({ turn: { pitch: 0, yaw: 0 } });
    };
  }, [setInput]);

  const updateFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const r = Math.max(1, rect.width / 2);
    let x = (e.clientX - (rect.left + r)) / r;
    let y = (e.clientY - (rect.top + r)) / r;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    setKnob({ x, y });
    // Dragging stick up (negative clientY) pitches nose UP (+1); dragging right yaws RIGHT (+1).
    setInput({ turn: { yaw: x, pitch: -y } });
  };

  const reset = () => {
    activePointer.current = null;
    setDragging(false);
    setKnob({ x: 0, y: 0 });
    setInput({ turn: { pitch: 0, yaw: 0 } });
  };

  return (
    <div
      role="application"
      aria-label={autopilotActive ? 'Free-look pitch and yaw stick' : 'Pitch and yaw flight stick'}
      title={autopilotActive ? 'Free-Look Pitch / Yaw (Autopilot)' : 'Pitch / Yaw Stick'}
      className="wp-hud-interactive wp-pitch-yaw-pad"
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
    >
      <span className="wp-pitch-yaw-pad__tick wp-pitch-yaw-pad__tick--n" aria-hidden="true">
        ▲
      </span>
      <span className="wp-pitch-yaw-pad__tick wp-pitch-yaw-pad__tick--s" aria-hidden="true">
        ▼
      </span>
      <span className="wp-pitch-yaw-pad__tick wp-pitch-yaw-pad__tick--w" aria-hidden="true">
        ◀
      </span>
      <span className="wp-pitch-yaw-pad__tick wp-pitch-yaw-pad__tick--e" aria-hidden="true">
        ▶
      </span>
      <span className="wp-pitch-yaw-pad__label" aria-hidden="true">
        {autopilotActive ? 'CAM' : 'P/Y'}
      </span>
      <div
        className={`wp-pitch-yaw-pad__knob${dragging ? ' wp-pitch-yaw-pad__knob--active' : ''}`}
        style={{
          left: `${50 + knob.x * 34}%`,
          top: `${50 + knob.y * 34}%`,
          transition: dragging ? 'none' : 'left 0.12s ease, top 0.12s ease',
        }}
      />
    </div>
  );
}
