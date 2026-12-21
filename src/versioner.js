/* versioner */
const diff = () => {
  if (!S.versions.length) return [];
  const v = S.versions.at(-1),
    out = [],
    show = (k, x) => (k === 'sak' ? x || 'bedömd' : k === 'satt' ? (x ? 'ja' : 'nej') : x || 'tomt');
  for (const o of sorted()) {
    const b = v.objs.find(x => x.id === o.id);
    if (!b) {
      out.push([o, ['Nytt objekt']]);
      continue;
    }
    const ch = Object.keys(N)
      .filter(k => (k === 'sak' ? (o[k] || 'bedömd') !== (b[k] || 'bedömd') : o[k] !== b[k]))
      .map(k => `${N[k]}: ${show(k, b[k])} → ${show(k, o[k])}`);
    if (o.x !== b.x || o.y !== b.y) ch.push('Flyttad på kartan');
    const a = calc(b),
      c = calc(o);
    for (const [k, t] of [
      ['v', 'Sprängning V10'],
      ['s', 'Schakt, pålning'],
      ['p', 'Packning'],
    ])
      if (rnd(a[k]) !== rnd(c[k])) ch.push(`${t}: ${rnd(a[k])} → ${rnd(c[k])} mm/s`);
    if (ch.length) out.push([o, ch]);
  }
  for (const b of v.objs) if (!get(b.id)) out.push([b, ['Borttaget objekt']]);
  return out;
};
const lower = o => {
  const b = S.versions.at(-1)?.objs.find(x => x.id === o.id);
  if (!b || !get(o.id)) return false;
  const a = calc(b),
    c = calc(o);
  return ['v', 's', 'p'].some(k => c[k] < a[k] - 1e-9);
};
const radCh = () => {
  const a = S.versions.at(-1)?.rad,
    b = rad();
  return a
    ? Object.keys(ZC)
        .filter(z => a[z] !== b[z])
        .map(z => `${ZC[z][2]}: ${a[z]} → ${b[z]} m`)
    : [];
};
const vVer = () => {
  const d = diff(),
    v = S.versions.at(-1),
    rc = radCh();
  if (!v)
    return `<div class="row sp"><h2>Ingen version är låst</h2><button class="pri" data-a="issue"${S.objs.length ? '' : ' disabled'}>Lås version 1</button></div><p style="margin-top:10px">Lås en version när riskanalysen skickas. Därefter visar den här sidan allt som ändras.</p>`;
  return `<div class="row sp"><h2>${d.length ? `${d.length} objekt stämmer inte med version ${v.n}` : `Alla objekt stämmer med version ${v.n}`}</h2><button class="pri" data-a="issue"${d.length || rc.length ? '' : ' disabled'}>Lås version ${v.n + 1}</button></div>
${d.length ? `<p class="warn">Om ändringarna är rätt behöver riskanalysen från ${v.date} en ny revision.</p>` : ''}${d.map(([o, c]) => `<div class="ver"><h3>Objekt ${esc(o.nr)}, ${esc(o.adr || 'adress saknas')}</h3>${c.map(x => `<div>${esc(x)}</div>`).join('')}${lower(o) ? '<p class="warn">Riktvärdet är lägre än i den låsta versionen. Se till att entreprenören får det nya värdet.</p>' : ''}<label class="fld" style="margin-top:8px;max-width:640px">Orsak till ändringen<input id="ors-${o.id}" data-ors="${o.id}" value="${esc(S.orsak?.[o.id])}" autocomplete="off"></label></div>`).join('')}${rc.length ? `<div class="ver"><h3>Riskavstånd</h3>${rc.map(x => `<div>${esc(x)}</div>`).join('')}</div>` : ''}
<h2 style="margin:28px 0 8px">Låsta versioner</h2>${[...S.versions]
    .reverse()
    .map(
      x =>
        `<div class="ver">Version ${x.n}, ${x.date}, ${x.objs.length} objekt${x.logg?.length ? `<details><summary>Visa ändringarna</summary>${x.logg.map(g => `<p>${esc(g)}</p>`).join('')}</details>` : ''}</div>`,
    )
    .join('')}`;
};
const badge = () => {
  const n = diff().length + (radCh().length ? 1 : 0),
    b = $('#vn');
  b.textContent = n;
  b.hidden = !n;
};
