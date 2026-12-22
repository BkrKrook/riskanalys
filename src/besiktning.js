/* besiktning */
const mark = (m, c) =>
  m.t === 's'
    ? `<path d="${segm(m)
        .map(([a, b, x, y]) => `M${a} ${b}L${x} ${y}`)
        .join(
          '',
        )}" fill="none" stroke="${tfFarg(m.p)}" stroke-width="${c ? 18 : 5}" stroke-linecap="round"${dashed(m) ? ` stroke-dasharray="${c ? '50 45' : '16 13'}"` : ''}/>`
    : m.t === 'k' && m.s.startsWith('X ')
      ? (z =>
          `<g fill="${tfFarg(m.p)}" font-size="${z}" font-weight="800" text-anchor="middle" dominant-baseline="central"><rect x="${m.x - z * 0.95}" y="${m.y - z * 0.55}" width="${z * 1.1}" height="${z * 1.1}" fill="#fff" stroke="${tfFarg(m.p)}" stroke-width="${z * 0.08}"/><text x="${m.x - z * 0.4}" y="${m.y}">X</text><text x="${m.x + z * 0.65}" y="${m.y}">${m.s[2]}</text></g>`)(
          c ? 210 : 38,
        )
      : m.t === 'l'
        ? `<polyline points="${m.pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${tfFarg(m.p)}" stroke-width="${c ? 18 : 5}" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<text x="${m.x}" y="${m.y}" fill="${tfFarg(m.p)}" font-size="${c ? 210 : 38}" font-weight="800" text-anchor="middle" dominant-baseline="central" style="paint-order:stroke;stroke:#fff;stroke-width:${c ? 14 : 6}px">${esc(m.s)}</text>`;
const CH = 850,
  pic = f => `<image href="${f.src}" width="1000" height="${f.h}"/>`;
const prot = () => (S.prot[po] ??= { fas: [], rooms: [] });
const segs = ny => {
  const l = tfLista().map(
      k =>
        `<button data-p="${k}" aria-pressed="${k === phase}"><i style="background:${tfFarg(k)}"></i>${tfNamn(k)}</button>`,
    ),
    n = tfAnt();
  if (ny) {
    if (n < TFMAX)
      l.push(`<button data-a="mbny" aria-label="Lägg till en mellanbesiktning">+ mellanbesiktning</button>`);
    if (n > 1 && phase === tfMbK(n) && tfTom(phase))
      l.push(`<button data-a="mbbort">Ta bort ${tfNamn(phase).toLowerCase()}</button>`);
  }
  return l.join('');
};
const INF = [
  ['datum', 'Datum', 'date'],
  ['tid', 'Klockslag', 'time'],
  ['vader', 'Väderlek', 'text'],
  ['temp', 'Temperatur (°C)', 'text'],
  ['narv', 'Närvarande', 'text'],
  ['utf', 'Utförd besiktning', 's'],
  ['sk', 'Skickat till ägaren', 'date'],
  ['via', 'Skickat via', 's'],
  ['sign', 'Signatur', 'text'],
];
let pjOpen = false;
const ptit = s => [(s.projekt || s).nr, (s.projekt || s).namn].filter(Boolean).join(' ') || 'Nytt projekt',
  title = () => ptit(S);
const pjBox = o =>
  `<details${o ? ' open' : ''} style="margin:0 0 14px"><summary>Projektets uppgifter</summary><div class="inf">${PJF.map(([k, t]) => `<label class="fld">${t}<input id="pj-${k}" data-pj="${k}" maxlength="${k === 'anl' ? 90 : 45}" value="${esc(S.projekt[k])}" autocomplete="off"></label>`).join('')}</div></details>`;
const PJF = [
  ['nr', 'Projektnummer'],
  ['namn', 'Projektnamn'],
  ['sign', 'Signatur'],
  ['best', 'Beställare'],
  ['entr', 'Entreprenör'],
  ['anl', 'Anledning till besiktning'],
];
const fotoOn = (i, p) => inf(i).foto ?? (i === 0 && p.fas.some(f => !f.gam));
const inf = (ph = phase) => S.prot[po]?.info?.[ph] || {};
const bilN = () => {
  const p = S.prot[po];
  return p ? Math.ceil(p.fas.length / 8) + rumSidor(p).length : 0;
};
// besiktningstillfällen som skrivs i bilagornas sidhuvud, och sidhuvudets höjd i mm
const bilT = () => {
    const l = tfLista().filter(i => i <= phase && inf(i).datum);
    return l.length ? l : [phase];
  },
  bilH = () => Math.max(14, bilT().length * 4 + 2);
const phHtml = () =>
  [
    ['Projektnummer', S.projekt.nr || 'Saknas'],
    ['Objektsnummer', get(po).nr],
    ['Datum', inf().datum || 'Saknas'],
    ['Signatur', inf().sign || S.projekt.sign || 'Saknas'],
    ['Antal bilagor', bilN()],
  ]
    .map(([a, b]) => `<div><span>${a}</span>${esc(b)}</div>`)
    .join('');
const changed = () => {
  const p = S.prot[po];
  return (
    !!p && [...p.fas.map(f => f.marks), ...p.rooms.flatMap(r => Object.values(r.c))].flat().some(m => m.p === phase)
  );
};
const kvar = (ut = []) => {
  if (phase && inf().ingen && changed())
    return '<span class="red">Ingen förändring är ikryssat, men det finns markeringar från skedet.</span>';
  const m = INF.filter(([k]) => k !== 'narv' && k !== 'sign' && !ut.includes(k) && !inf()[k]).map(
    x => x[1][0].toLowerCase() + x[1].slice(1),
  );
  for (const [k, t] of [
    ['sign', 'signatur'],
    ['nr', 'projektnummer'],
  ])
    if (!S.projekt[k]) m.unshift(t);
  if (S.prot[po]?.fran && !S.prot[po].koll) m.push('kontroll på plats av de hämtade markeringarna');
  if (phase && !inf().ingen && !changed()) m.push('om något har förändrats');
  return m.length ? 'Kvar att fylla i: ' + esc(m.join(', ')) + '.' : 'Alla uppgifter är ifyllda.';
};
// sant om något saknas innan protokollet kan skickas till ägaren
const protFel = () => {
  const k = kvar(['sk', 'via']);
  if (k.startsWith('Alla')) return false;
  toast(k.replace(/<[^>]*>/g, '').replace('Kvar att fylla i:', 'Fyll i först:'));
  return true;
};
// Skickat via när bara kontaktpersonen får protokollet
const VIAK = 'e-post till kontaktperson';
const pmTill = o =>
  mejlM(o)
    .map(m => String(m.epost || '').trim())
    .filter(mejl);
const peT = o => {
  const e = agv(o).epost.trim(),
    f = pmTill(o).filter(x => x !== e);
  return e && !mejl(e)
    ? '<span class="red">Adressen ser inte ut som en e-postadress.</span>'
    : 'Sparas på fastighetskortet.' +
        (pmTill(o).length ? '' : ' Har ägaren ingen e-post? Välj Skapa protokoll för post.') +
        (f.length
          ? ` Protokollet skickas ${konBara(o) ? '' : 'även '}till ${esc(f.join(', '))}${konBara(o) ? ', inte till ägaren' : ''}.`
          : '');
};
let pm = null;
const pmBox = () => {
  if (!pm || pm.s !== S.id || pm.id !== po || pm.ph !== phase) return '';
  // Outlook i Windows tar bara emot filen när man delar, inte ämne och text. Där räknas delningen också som klar direkt när rutan öppnas
  const dela = !paWin() && !!navigator.canShare?.({ files: [pm.fil] }),
    st = dela
      ? [
          'Tryck på Dela och välj Mail. Adressen kopieras samtidigt.',
          'Klistra in adressen i fältet Till.',
          'Skicka mejlet.',
        ]
      : [
          'Tryck på Spara PDF och öppna mejl.',
          'Bifoga filen ' + pm.fil.name + ' i mejlet. Den ligger bland dina hämtade filer.',
          'Skicka mejlet.',
        ];
  return `<div class="box" id="pm"><h3>Protokollet är klart att skicka</h3><p style="margin:6px 0">Till: <b>${esc(pm.till.join(', '))}</b></p><ol style="margin:6px 0 12px;padding-left:22px">${st.map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="row">${dela ? '<button class="pri" data-a="pmdela">Dela</button>' : '<button class="pri" data-a="pmfil">Spara PDF och öppna mejl</button>'}<button data-a="pmx">Avbryt</button></div></div>`;
};
const pmKlar = t => {
  const p = pm;
  pm = null;
  if (S.id === p.s) {
    parkSpara(p.fil, { oid: p.id, onr: get(p.id)?.nr || '', ph: p.ph, sk: p.d, via: p.via, till: p.till }).then(ok => {
      if (ok && tab === 'besikt') render();
    });
    const i = (((S.prot[p.id] ??= { fas: [], rooms: [] }).info ??= {})[p.ph] ??= {});
    tick('i' + p.ph, S.prot[p.id]);
    i.sk = p.d;
    i.via = p.via;
    save();
    render();
  }
  toast(
    t +
      ` Skickat till ägaren är ifyllt med ${p.d}${p.via === VIAK ? ' och Skickat via med ' + VIAK : ''}.${mem ? '' : ' Protokollet är sparat i appen.'}`,
  );
};
