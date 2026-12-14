import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { createAutoTourState } from '../src/game/systems/autoTour';
import { useSession } from '../src/state';
import { ScanCard } from '../src/ui/hud/ScanCard';

describe('ScanCard auto-tour suppression', () => {
  beforeEach(() => {
    useSession.getState().goTo('menu');
  });

  it('opens ScanCard on manual scan but suppresses it during active Auto-Tour', () => {
    const s = useSession.getState();
    s.reportScan({
      anatomyId: 'incisor_tooth',
      omniLine: 'Incisor tooth scanned.',
    });

    const host = document.createElement('div');
    const root = createRoot(host);
    flushSync(() => root.render(createElement(ScanCard)));
    expect(host.innerHTML).toContain('wp-scan-card-wrap');
    expect(host.textContent).toContain('incisor tooth');

    const tour = createAutoTourState({
      systemQueue: ['digestive'],
      stops: ['incisor_tooth'],
      anatomy: {
        incisor_tooth: {
          name: 'Incisor tooth',
          zone: 'mouth',
          system: 'digestive',
          minimapRegion: 'head',
          function: 'Bites food.',
          omniLines: ['Incisor tooth scanned.'],
        },
      },
    })!;
    flushSync(() => {
      s.startAutoTour(tour);
      s.reportScan({
        anatomyId: 'incisor_tooth',
        omniLine: 'Incisor tooth scanned.',
      });
    });

    expect(host.innerHTML).toBe('');
    flushSync(() => root.unmount());
  });
});
