/* Elektro-Rechner (Online-Fassung) – öffnet auch ohne Internet. Online kommt immer die neueste Seite, offline die zuletzt geladene.
   Wird nur über https benutzt (GitHub Pages), nicht über die KNX-Brücke. Projekte liegen im localStorage, nicht hier. */
'use strict';
const LAGER = 'elektro-rechner-app', START = new URL('./', self.registration.scope).href, BEIWERK = ['manifest.json', 'icon-180.png', 'icon-192.png'], WARTEN = 3000;
const url = p => new URL(p, START).href;
const echt = t => t.includes('<title>Elektro-Rechner') && t.trimEnd().endsWith('</html>');      /* keine Anmeldeseite eines WLANs, nichts Abgebrochenes */
const antwort = t => new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
async function frisch(u, signal) { const r = await fetch(u, { cache: 'no-cache', credentials: 'same-origin', signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; }
async function merken(text) {
  if (!echt(text)) return; const l = await caches.open(LAGER); await l.put(START, antwort(text));
  await Promise.all(BEIWERK.map(async b => { try { if (!await l.match(url(b))) await l.put(url(b), await frisch(url(b))); } catch (e) { /* nur Symbole */ } }));
}
async function seite(ev) {
  const alt = await (await caches.open(LAGER)).match(START), ac = new AbortController(), uhr = alt && setTimeout(() => ac.abort(), WARTEN);      /* schlechtes Netz: nicht ewig warten */
  try { const text = await (await frisch(START, ac.signal)).text(); if (!echt(text)) throw new Error('fremde Seite'); ev.waitUntil(merken(text).catch(() => {})); return antwort(text); }
  catch (e) { return alt || fetch(ev.request); } finally { clearTimeout(uhr); }
}
self.addEventListener('install', ev => { ev.waitUntil(frisch(START).then(r => r.text()).then(merken)); self.skipWaiting(); });
self.addEventListener('activate', ev => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^elektro-v\d+$/.test(k)) await caches.delete(k);      /* Speicher der alten Fassung; andere Apps derselben Adresse (Kalorienzähler) nicht anfassen */
  await self.clients.claim();
})()));
self.addEventListener('fetch', ev => {
  const r = ev.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || !r.url.startsWith(START)) return;
  if (r.mode === 'navigate') { if (u.pathname === new URL(START).pathname || u.pathname.endsWith('/index.html')) ev.respondWith(seite(ev)); return; }
  ev.respondWith(caches.open(LAGER).then(l => l.match(r)).then(x => x || fetch(r)));
});
