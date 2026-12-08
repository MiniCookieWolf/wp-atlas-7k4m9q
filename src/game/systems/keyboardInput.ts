// Keyboard + canvas drag → session.input (touch buttons/joystick are Gemini's src/ui/hud). Game-side, no DOM rendering.
import { useEffect } from 'react';
import { useSession } from '../../state';
import { goBack } from '../scenes/flow';

export function useKeyboardAndMouseInput(target: HTMLElement | null) {
  useEffect(() => {
    const keys = new Set<string>();
    const s = () => useSession.getState();
    const sync = () => {
      const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const y = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const alt = (keys.has('KeyE') || keys.has('Space') ? 1 : 0) - (keys.has('KeyQ') || keys.has('ControlLeft') ? 1 : 0);
      const yaw = (keys.has('KeyL') ? 1 : 0) - (keys.has('KeyJ') ? 1 : 0);
      const pitch = (keys.has('KeyI') ? 1 : 0) - (keys.has('KeyK') ? 1 : 0);
      s().setInput({
        move: { x, y },
        turn: { yaw, pitch },
        altitude: alt as -1 | 0 | 1,
        boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      });
    };
    let keyRDownAt = 0;
    let keyFTimer: ReturnType<typeof setTimeout> | null = null;
    let keyFLongPress = false;
    const cancelKeyF = () => {
      if (keyFTimer) {
        clearTimeout(keyFTimer);
        keyFTimer = null;
      }
    };
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'KeyC' && !e.repeat) s().setCameraMode(s().cameraMode === 'third' ? 'first' : 'third');
      else if (e.code === 'KeyP' && !e.repeat && s().screen === 'exploration') s().setPhotoMode(!s().photoMode);
      else if (e.code === 'KeyR' && !e.repeat) {
        keyRDownAt = performance.now();
        s().setHoldingLevel(true);
      } else if (e.code === 'BracketLeft') s().setBusScale(s().busScale - 0.05);
      else if (e.code === 'BracketRight') s().setBusScale(s().busScale + 0.05);
      else if (e.code === 'Minus') s().setSpeed(s().speed - 0.1);
      else if (e.code === 'Equal') s().setSpeed(s().speed + 0.1);
      else if (e.code === 'KeyF' && !e.repeat) {
        keyFLongPress = false;
        cancelKeyF();
        keyFTimer = setTimeout(() => {
          keyFLongPress = true;
          s().triggerEntrancePulse();
        }, 320);
      } else if (e.code === 'KeyG' && !e.repeat) s().toggleHeadlamp();
      else if (e.code === 'Escape') {
        if (s().photoMode) s().setPhotoMode(false);
        else if (s().screen === 'exploration') s().setPaused(!s().paused);
        else goBack();
      }
      keys.add(e.code);
      sync();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'KeyR') {
        s().setHoldingLevel(false);
        if (keyRDownAt > 0 && performance.now() - keyRDownAt < 260) {
          s().toggleAutoLevel();
        }
        keyRDownAt = 0;
      } else if (e.code === 'KeyF') {
        cancelKeyF();
        if (!keyFLongPress) {
          s().requestScan();
        }
        keyFLongPress = false;
      }
      keys.delete(e.code);
      sync();
    };
    const blur = () => {
      keys.clear();
      s().setHoldingLevel(false);
      keyRDownAt = 0;
      cancelKeyF();
      keyFLongPress = false;
      sync();
    };

    // Drag on the canvas to look (mouse or touch). Deltas accumulate; the flight system consumes them.
    // Tracked per pointer with clientX/Y because iOS Safari reports movementX = 0 for touch.
    const last = new Map<number, { x: number; y: number }>();
    const pdown = (e: PointerEvent) => {
      last.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const pup = (e: PointerEvent) => {
      last.delete(e.pointerId);
    };
    const pmove = (e: PointerEvent) => {
      const prev = last.get(e.pointerId);
      if (!prev) return;
      last.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const look = s().input.look;
      s().setInput({ look: { x: look.x + e.clientX - prev.x, y: look.y + e.clientY - prev.y } });
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    target?.addEventListener('pointerdown', pdown);
    window.addEventListener('pointerup', pup);
    window.addEventListener('pointercancel', pup);
    window.addEventListener('pointermove', pmove);
    return () => {
      cancelKeyF();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      target?.removeEventListener('pointerdown', pdown);
      window.removeEventListener('pointerup', pup);
      window.removeEventListener('pointercancel', pup);
      window.removeEventListener('pointermove', pmove);
    };
  }, [target]);
}
