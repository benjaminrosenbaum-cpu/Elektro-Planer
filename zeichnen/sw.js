/* Zeichnungstool ohne Internet. Erstellen.sh setzt den STAND: neue Fassung = neuer Vorrat, sie gilt ab dem nächsten Öffnen.
   Zeichnungen liegen nicht hier, sondern in der Datenbank des Browsers. */
'use strict';
const VORRAT = 'zeichnungstool-b95fd33b11', DATEIEN = ['./', 'lib/pdf.min.js', 'lib/pdf.worker.min.js', 'manifest.json', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VORRAT).then(async c => {
  for (const d of DATEIEN) { const r = await fetch(d, { cache: 'no-cache' }); if (!r.ok || r.redirected) throw new Error(d + ' ' + r.status); if (d === './' && !(await r.clone().text()).includes('<title>Zeichnungstool')) throw new Error('fremde Seite'); await c.put(d, r); }
})));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('zeichnungstool-') && k !== VORRAT).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(VORRAT).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
