let lw = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== lw) {
    lw = innerWidth;
    drawMap();
  }
});
const rutt = () => {
  const id = location.hash.slice(1);
  return M.some(m => m.id === id) ? oppna(id, null, true) : hem(true);
};
addEventListener('popstate', () => {
  if (!$('#app').inert) rutt();
});
addEventListener('unhandledrejection', e => {
  console.error(e.reason);
  toast('Något gick fel. Ladda om sidan och försök igen.');
});
// som webbsida: hemskärmsikon, arbete utan täckning och lagring som webbläsaren inte rensar
const WEB = /^https?:$/.test(location.protocol),
  IOS =
    /iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let tipBort = false;
try {
  tipBort = !!localStorage.getItem('hemtips');
} catch {}
if (WEB) {
  for (const [r, f] of [
    ['manifest', 'manifest.webmanifest'],
    ['apple-touch-icon', 'ikon-180.png'],
    ['icon', 'ikon-192.png'],
  ]) {
    const l = document.createElement('link');
    l.rel = r;
    l.href = f;
    document.head.append(l);
  }
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  const nyV = async () => {
    try {
      const v = (await (await fetch('version.txt', { cache: 'no-store' })).text()).trim();
      if (/^[\w.-]{1,40}$/.test(v) && v !== VER) $('#nyv').hidden = false;
    } catch {}
  };
  $('#nyvb').onclick = async () => {
    await flush();
    location.reload();
  };
  setTimeout(nyV, 3000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') nyV();
  });
  navigator.storage?.persist?.().catch(() => {});
}
render();
$('#app').inert = true;
(async () => {
  try {
    await Promise.race([idb(), new Promise((_, no) => setTimeout(() => no(Error('lagring')), 4000))]);
  } catch {
    mem = new Map();
    nosave = true;
    info('Här kan inget sparas. Det du fyller i försvinner när du stänger sidan.');
    $('#stopp').showModal();
  }
  // projektet från versionen med bara ett projekt flyttas in, originalet ligger kvar som state2-kopia
  if (!mem)
    try {
      const g = await las(o => o.get('state2'));
      if (g?.v === 2) {
        const s = nor(g),
          har = g.objs.length || g.bg || g.projekt.nr || g.projekt.namn || g.logg.length,
          m = har && sum(s);
        await skriv(o => {
          o.put(g, 'state2-kopia');
          o.delete('state2');
          if (har) {
            o.put(s, 'p:' + s.id);
            o.put(m, 'm:' + s.id);
          }
        });
      }
      kopiaD = (await las(o => o.get('kopia'))) || '';
      kopiaT = (await las(o => o.get('kopiaT'))) || '';
    } catch (e) {
      console.error(e);
      toast('Det tidigare projektet kunde inte flyttas in. Öppna det från projektfilen.');
    }
  M = await DB.all();
  $('#app').inert = false;
  await rutt();
})();
