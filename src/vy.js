const render = () => {
  $('#proj').textContent = tab === 'hem' ? 'Riskanalys och besiktning' : title();
  $('nav').style.display = tab === 'hem' ? 'none' : '';
  $('header').style.paddingBottom = tab === 'hem' ? '14px' : '';
  for (const b of document.querySelectorAll('nav button'))
    b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const m = $('.map'),
    sx = m?.scrollLeft,
    sy = m?.scrollTop;
  $('#app').innerHTML =
    arkB() +
    (tab === 'hem' ? '' : sparB()) +
    { hem: vHem, avis: vAv, karta: vKarta, tabell: vTabell, rapport: vRap, besikt: vBes, ver: vVer }[tab]();
  badge();
  ro();
  if (tab === 'karta' && S.bg) {
    drawMap();
    const w = $('.map');
    w.onclick = mapClick;
    w.onkeydown = e => {
      const g = e.target.closest('.mk');
      if (g && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        pick(g.dataset.id);
      }
    };
    if (m) {
      w.scrollLeft = sx;
      w.scrollTop = sy;
    } else {
      const p = (w.clientWidth * zoom) / 1000;
      w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2;
      w.scrollTop = zoom > 1 ? (MAR + S.bg.h) * p - w.clientHeight : MAR * p;
    }
  }
};
