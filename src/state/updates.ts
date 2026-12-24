import { Store } from './store';

/**
 * Registers the service worker that makes the site work offline, and reports a waiting new version.
 * The update is applied only when the user asks, so a page never changes in the middle of work.
 */
class UpdateStore extends Store<{ ready: boolean }> {
  private waiting: ServiceWorker | null = null;

  constructor() {
    super({ ready: false });
  }

  async start() {
    if (__SINGLE_FILE__ || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      const check = (worker: ServiceWorker | null) => {
        // Without a controller this is the first install, not an update.
        if (worker?.state !== 'installed' || !navigator.serviceWorker.controller) return;
        this.waiting = worker;
        this.set({ ready: true });
      };
      check(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => check(installing));
      });
    } catch {
      // The tool works without it; only offline reloads are lost.
    }
  }

  apply() {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    this.waiting?.postMessage('activate');
  }
}

export const updates = new UpdateStore();
