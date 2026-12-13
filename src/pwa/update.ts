// "Check for update" (Settings). The service worker (vite-plugin-pwa, autoUpdate) normally only looks for a new
// build when the page loads. This asks it now; a new build is installed, takes over and the page reloads into it.
import { registerSW } from 'virtual:pwa-register';

export type UpdateResult = 'updating' | 'latest' | 'offline' | 'unsupported';

let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null;
let registration: ServiceWorkerRegistration | undefined;

/** Called once from main.tsx in place of a bare registerSW(). */
export function startServiceWorker(): void {
  applyUpdate = registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      registration = reg;
    },
  });
}

const reload = () => window.location.reload();

/** Wait until `worker` is active (or redundant), up to `ms`. */
function activated(worker: ServiceWorker, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (worker.state === 'activated') return resolve(true);
    const timer = setTimeout(() => resolve(false), ms);
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated' || worker.state === 'redundant') {
        clearTimeout(timer);
        resolve(worker.state === 'activated');
      }
    });
  });
}

/**
 * Look for a newer deployed build. On 'updating' the page reloads itself into the new version shortly after.
 * Without a service worker (dev server, unsupported browser) it just reloads, which fetches the newest files.
 */
export async function checkForUpdate(): Promise<UpdateResult> {
  const reg = registration ?? (await navigator.serviceWorker?.getRegistration().catch(() => undefined));
  if (!reg) {
    reload();
    return 'unsupported';
  }
  if (!navigator.onLine) return 'offline';
  try {
    await reg.update();
  } catch {
    return 'offline';
  }
  const next = reg.installing ?? reg.waiting;
  if (!next) return 'latest';
  // autoUpdate builds skip waiting; ask explicitly as well, then reload once the new worker is in charge
  let done = false;
  const reloadOnce = () => {
    if (done) return;
    done = true;
    reload();
  };
  void applyUpdate?.(false);
  navigator.serviceWorker.addEventListener('controllerchange', reloadOnce, { once: true });
  void activated(next, 30000).then(reloadOnce);
  return 'updating';
}
