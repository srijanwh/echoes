// Keeps the whole game on the phone, so it opens with no cable and no internet.
const STORE = 'echoes-v13', THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
const FONTS = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Atkinson+Hyperlegible:wght@400;700&display=swap';
const HAND = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Caveat:wght@700&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap';
const FILES = ['lobby.html', 'storefront.html', 'office.html', 'washroom.html', 'dinner.html', 'index.html', 'organiser.html', 'css/echoes.css', 'css/race.css', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', ...['anya', 'kabir', 'leela', 'man', 'nandini', 'rohan', 'sameer', 'seller', 'vikram'].flatMap(n => [`models/${n}.bin`, `models/${n}.webp`]), ...['iphone-ar', 'particles', 'figure', 'case', 'race', 'home', 'organiser', 'puzzles', 'puzzles-washroom', 'puzzles-lobby', 'puzzles-office', 'puzzles-shop', 'scene-dinner', 'scene-washroom', 'scene-lobby', 'scene-office', 'scene-shop', 'sound', 'stall', 'app-dinner', 'app-washroom', 'app-lobby', 'app-office', 'app-shop'].map(n => `js/${n}.js`)];

// Some hosts forward dinner.html to /dinner. A forwarded copy can't be shown as a page later, so save it as an ordinary one.
const plain = async r => r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(STORE);
  await Promise.all([...FILES, THREE_URL].map(async f => { const r = await fetch(f, { cache: 'reload', mode: 'cors' }); if (!r.ok) throw new Error(f); await c.put(f, await plain(r)); }));
  for (const page of [FONTS, HAND]) try { // fonts are nice to have: the game still works without them
    const css = await fetch(page); await c.put(page, css.clone());
    const urls = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(async u => c.put(u, await fetch(u))));
  } catch (err) {}
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('echoes-') && k !== STORE) await caches.delete(k); await self.clients.claim(); })()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith((async () => {
    const c = await caches.open(STORE), saved = async () => { const o = { ignoreSearch: own, ignoreVary: true }, u = e.request.url.split(/[?#]/)[0]; return (await c.match(e.request, o)) || (own ? (await c.match(u.endsWith('/') ? u + 'index.html' : u + '.html', o)) : undefined); };
    if (!own) return (await saved()) || fetch(e.request);
    try { const r = await fetch(e.request, { cache: 'no-cache' }); if (r.ok) c.put(e.request.url.split('?')[0], r.clone()); return r; } // newest version while the computer is connected
    catch (err) { return (await saved()) || Response.error(); }
  })());
});
