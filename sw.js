// Sparar appen i enheten så att den öppnas utan täckning. Projekten ligger i webbläsarens egen lagring, inte här.
const C = 'riskanalys-1',
  FILER = ['./', 'index.html', 'manifest.webmanifest', 'ikon-180.png', 'ikon-192.png', 'ikon-512.png'];
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(C)
      .then(c => c.addAll(FILER))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))
      .then(() => self.clients.claim()),
  ),
);
// nätet först, så att en ny version syns direkt. Sidan själv frågar alltid servern (no-cache), så att webbläsarens minne inte ger en gammal version. Svarar nätet inte inom 4 sekunder används den sparade
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const nat = fetch(r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache' }) : r).then(s => {
    if (s.ok) {
      const k = s.clone();
      e.waitUntil(caches.open(C).then(c => c.put(r, k)));
    }
    return s;
  });
  e.respondWith(
    Promise.race([nat, new Promise((_, nej) => setTimeout(nej, 4000))]).catch(() =>
      caches
        .match(r, { ignoreSearch: true })
        .then(m => m || (r.mode === 'navigate' ? caches.match('./') : null))
        .then(m => m || nat),
    ),
  );
});
