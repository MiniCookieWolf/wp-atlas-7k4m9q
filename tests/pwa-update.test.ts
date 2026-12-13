import { afterEach, describe, expect, it, vi } from 'vitest';

const applyUpdate = vi.fn(async () => {});
vi.mock('virtual:pwa-register', () => ({ registerSW: () => applyUpdate }));

function fakeRegistration(opts: { installing?: object | null; fail?: boolean }) {
  return {
    installing: null as object | null,
    waiting: null,
    update: vi.fn(async function (this: { installing: object | null }) {
      if (opts.fail) throw new Error('network');
      this.installing = opts.installing ?? null;
    }),
  };
}

function stubWorkerApi(reg: unknown, onLine = true) {
  const listeners: Record<string, () => void> = {};
  vi.stubGlobal('navigator', {
    onLine,
    serviceWorker: {
      getRegistration: async () => reg,
      addEventListener: (type: string, fn: () => void) => (listeners[type] = fn),
    },
  });
  return listeners;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  applyUpdate.mockClear();
});

describe('checkForUpdate', () => {
  it('reports the newest version when the server has nothing new', async () => {
    const reg = fakeRegistration({});
    stubWorkerApi(reg);
    const { checkForUpdate } = await import('../src/pwa/update');
    expect(await checkForUpdate()).toBe('latest');
    expect(reg.update).toHaveBeenCalledOnce();
    expect(applyUpdate).not.toHaveBeenCalled();
  });

  it('installs a newer build and reloads once it takes over', async () => {
    const worker = { state: 'installing', addEventListener: vi.fn() };
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    const listeners = stubWorkerApi(fakeRegistration({ installing: worker }));
    const { checkForUpdate, startServiceWorker } = await import('../src/pwa/update');
    startServiceWorker();
    expect(await checkForUpdate()).toBe('updating');
    expect(applyUpdate).toHaveBeenCalledWith(false);
    listeners.controllerchange!();
    listeners.controllerchange!();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('says offline instead of reloading when the server cannot be reached', async () => {
    stubWorkerApi(fakeRegistration({ fail: true }));
    const { checkForUpdate } = await import('../src/pwa/update');
    expect(await checkForUpdate()).toBe('offline');
    stubWorkerApi(fakeRegistration({}), false);
    expect(await checkForUpdate()).toBe('offline');
  });
});
