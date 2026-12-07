import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedFlag = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedFlag = true;
    notify();
  });
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  if (installedFlag) return true;
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) {
      return true;
    }
  }
  return Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
}

/** Captures Chrome's `beforeinstallprompt` so the UI can trigger one-tap web-app installation. */
export function usePwaInstall() {
  const [canInstall, setCanInstall] = useState(() => !isRunningStandalone() && deferredPrompt !== null);

  useEffect(() => {
    const sync = () => setCanInstall(!isRunningStandalone() && deferredPrompt !== null);
    listeners.add(sync);
    sync();
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    notify();
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        installedFlag = true;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  return { canInstall, promptInstall };
}
