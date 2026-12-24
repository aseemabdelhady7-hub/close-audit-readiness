/*
 * Offline support. It stores this site's own files and serves them back; it never handles a request
 * to another site and never sees user data. The build fills in the two constants.
 */
const VERSION = '__VERSION__';
const FILES = __FILES__;

const CACHE = `ftcar-app-${VERSION}`;
const BASE = new URL('./', self.location.href);

self.addEventListener('install', (event) => {
  // "integrity" makes the browser refuse a file that differs from the one in this build.
  const requests = FILES.map(
    ([path, integrity]) => new Request(new URL(path, BASE), { cache: 'reload', integrity }),
  );
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith('ftcar-app-') && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'activate') self.skipWaiting();
});

const paths = new Set(FILES.map(([path]) => new URL(path, BASE).pathname));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== BASE.origin) return;
  const path = url.pathname === BASE.pathname ? `${BASE.pathname}index.html` : url.pathname;
  if (!paths.has(path)) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(new URL(path, BASE)))
      .then((response) => response ?? Response.error()),
  );
});
