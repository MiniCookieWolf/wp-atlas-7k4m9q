// Screen flow rules (C1.1). The UI calls useSession.goTo(); these rules decide where "back" goes
// and keep the browser / Android back button in step with the game's screens.
import { useEffect } from 'react';
import { useSession, type Screen } from '../../state';

/** Where "back" leads from each screen (null = nowhere: let the browser leave the app). */
export const BACK_TARGET: Record<Screen, Screen | null> = {
  menu: null,
  settings: 'menu',
  credits: 'menu',
  gallery: 'menu',
  intro: 'menu',
  levelSelect: 'menu',
  scenarioSelect: 'levelSelect',
  exploration: 'scenarioSelect',
};

export function goBack(): boolean {
  const s = useSession.getState();
  const target = BACK_TARGET[s.screen];
  if (!target) return false;
  s.goTo(target);
  return true;
}

/**
 * Keeps one guard entry in browser history while the player is past the main menu,
 * so the phone's back button/gesture goes back one screen instead of closing the game.
 */
export function useBackButton() {
  useEffect(() => {
    const GUARD = { wanderpaw: true };
    const ensureGuard = () => {
      if (useSession.getState().screen !== 'menu' && !history.state?.wanderpaw) history.pushState(GUARD, '');
    };
    const onPop = () => {
      goBack();
      ensureGuard();
    };
    const unsub = useSession.subscribe((s, prev) => {
      if (s.screen !== prev.screen) ensureGuard();
    });
    window.addEventListener('popstate', onPop);
    ensureGuard();
    return () => {
      unsub();
      window.removeEventListener('popstate', onPop);
    };
  }, []);
}
