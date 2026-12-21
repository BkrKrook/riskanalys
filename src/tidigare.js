/* samma byggnad i andra projekt */
const SK = ['förbesiktad', 'mellanbesiktad', 'efterbesiktad'],
  nm = s =>
    String(s || '')
      .toLowerCase()
      .replace(/[\s:,.-]+/g, ' ')
      .trim();
const andra = () =>
  M.filter(m => m.id !== S.id)
    .flatMap(m => m.objs.filter(o => o.fast || o.adr).map(o => ({ ...o, m })))
    .sort((a, b) => (b.b?.d || b.m.andr || '').localeCompare(a.b?.d || a.m.andr || ''));
const sokO = (l, q) => {
  const w = nm(q).split(' ').filter(Boolean);
  return w.length
    ? l.filter(x => {
        const t = nm(x.fast + ' ' + x.adr);
        return w.every(v => t.includes(v));
      })
    : [];
};
const bTxt = x => (x.b ? SK[tfBas(x.b.k)] + ' ' + x.b.d : 'inte besiktad');
const trad = x =>
  `<div class="tid"><b>${esc([x.fast, x.adr].filter(Boolean).join(', '))}</b><br><small class="mut">${esc(ptit(x.m))}, objekt ${esc(x.nr)}, ${bTxt(x)}${x.m.ark ? ', arkiverat' : ''}</small><div class="row"><button data-hu="${x.m.id}:${x.id}">Hämta uppgifter</button>${x.inneh ? `<button data-hb="${x.m.id}:${x.id}">Hämta besiktning</button>` : ''}<button data-oo="${x.m.id}:${x.id}">Öppna projektet</button></div></div>`;
const tidB = o => {
  const l = S.ark ? [] : andra();
  if (!l.length) return '';
  const t = l.filter(x => (nm(o.fast) && nm(x.fast) === nm(o.fast)) || (nm(o.adr) && nm(x.adr) === nm(o.adr)));
  return `${t.length ? `<div class="box"><h3>Kan finnas i tidigare projekt</h3><p class="mut" style="margin:4px 0 8px">Samma fastighet eller adress. Kontrollera att det är samma ort.</p>${t.slice(0, 5).map(trad).join('')}</div>` : ''}<details><summary>Sök i tidigare projekt</summary><label class="fld">Fastighet eller adress<input id="tsok" autocomplete="off"></label><div id="tres"></div></details>`;
};
const franT = f => `${esc(f.titel)}, objekt ${esc(f.nr)}`;
