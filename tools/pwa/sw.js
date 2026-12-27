// Tryb offline. Wersję i listę plików wstawia tools/content/postbuild.mjs.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const SHELL = '/index.csr.html';
const APP = `kursdopolicji-${VERSION}`;
/** Pytania z opłaconego planu. Znikają po wylogowaniu, zwrocie i odmowie serwera. */
const PRO = 'kursdopolicji-pro';
/** Zdjęcia do treningu wzrokowego (prawie 5 MB). Zapisują się dopiero przy pierwszym użyciu. */
const PHOTOS = 'kursdopolicji-zdjecia';
const PHOTO = /^\/assets\/(krakow|warszawa)-\d+\.jpg$/;
const ENDS_PRO = ['/api/auth/logout', '/api/account/delete', '/api/withdraw'];
const TIMEOUT = 5000;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(APP).then((cache) =>
      Promise.all(
        FILES.map(async (path) => {
          const res = await fetch(path, { cache: 'no-cache' });
          if (!res.ok) throw new Error(`${path}: ${res.status}`);
          // Kopia bez śladu przekierowania, bo takiej odpowiedzi nie można użyć do nawigacji.
          await cache.put(path, new Response(res.body, { headers: res.headers }));
        }),
      ),
    ),
  );
});

// Nowa wersja czeka, aż zamkną się stare karty, więc nikomu nie zniknie kod w trakcie testu.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('kursdopolicji-') && ![APP, PRO, PHOTOS].includes(key))
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

/** Najpierw sieć. Zapis tylko wtedy, gdy sieć zawiedzie albo milczy zbyt długo. */
async function networkFirst(request, key) {
  const saved = () => caches.open(APP).then((c) => c.match(key));
  let timer;
  const late = new Promise((resolve) => {
    timer = setTimeout(async () => {
      const hit = await saved();
      if (hit) resolve(hit);
    }, TIMEOUT);
  });
  try {
    return await Promise.race([fetch(request), late]);
  } catch (error) {
    const hit = await saved();
    if (hit) return hit;
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function proQuestions(request) {
  const cache = await caches.open(PRO);
  let res;
  try {
    res = await fetch(request);
  } catch (error) {
    const hit = await cache.match(request.url);
    if (hit) return hit;
    throw error;
  }
  if (res.ok) await cache.put(request.url, res.clone());
  else if (res.status === 401 || res.status === 403) await caches.delete(PRO);
  return res;
}

async function photo(request) {
  const cache = await caches.open(PHOTOS);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await cache.put(request.url, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.method === 'POST' && ENDS_PRO.includes(url.pathname)) e.waitUntil(caches.delete(PRO));
  if (request.method !== 'GET') return;
  if (url.pathname === '/api/questions') return e.respondWith(proQuestions(request));
  if (url.pathname.startsWith('/api/')) return;
  if (PHOTO.test(url.pathname)) return e.respondWith(photo(request));
  if (request.mode === 'navigate') return e.respondWith(networkFirst(request, SHELL));
  if (!FILES.includes(url.pathname)) return;
  // Pliki z odciskiem w nazwie nigdy się nie zmieniają.
  if (/-[\w-]{8}\.(js|css|woff2)$/.test(url.pathname))
    e.respondWith(
      caches
        .open(APP)
        .then((c) => c.match(url.pathname))
        .then((r) => r ?? fetch(request)),
    );
  else e.respondWith(networkFirst(request, url.pathname));
});
