/* Zeichnungstool ohne Internet. Online kommt immer die neueste Seite, offline (oder nach 4 s ohne Antwort) die gespeicherte.
   Erstellen.sh setzt den STAND. Zeichnungen liegen nicht hier, sondern in der Datenbank des Browsers. */
'use strict';
const VORRAT = 'zeichnungstool-fa32bf7afc', DATEIEN = ['./', 'lib/pdf.min.js', 'lib/pdf.worker.min.js', 'manifest.json', 'icon-180.png', 'icon-512.png'];
const echt = t => t.includes('<title>Zeichnungstool') && t.trimEnd().endsWith('</html>');      /* keine Anmeldeseite eines WLANs, nichts Abgebrochenes */
self.addEventListener('install', e => e.waitUntil(caches.open(VORRAT).then(async c => {
  for (const d of DATEIEN) { const r = await fetch(d, { cache: 'no-cache' }); if (!r.ok || r.redirected) throw new Error(d + ' ' + r.status); if (d === './' && !echt(await r.clone().text())) throw new Error('fremde Seite'); await c.put(d, r); }
}).then(() => self.skipWaiting())));      /* sofort gültig, nicht erst wenn alle Tabs geschlossen sind */
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('zeichnungstool-') && k !== VORRAT).map(k => caches.delete(k)))).then(() => self.clients.claim())));
async function seite(e) {
  const c = await caches.open(VORRAT), alt = await c.match('./'), ac = new AbortController(), uhr = alt && setTimeout(() => ac.abort(), 4000);
  try {
    const r = await fetch('./', { cache: 'no-cache', signal: ac.signal }), t = await r.text(); if (!r.ok || !echt(t)) throw new Error('fremde Seite');
    const neu = () => new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); e.waitUntil(c.put('./', neu()).catch(() => {})); return neu();
  } catch (x) { return alt || fetch(e.request); } finally { clearTimeout(uhr); }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') return e.respondWith(seite(e));
  e.respondWith(caches.open(VORRAT).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
