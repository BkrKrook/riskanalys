/* avisering: ägaren ligger i o.ag, tider och utskick per skede i o.av[0-2] */
const AG0 = { fn: '', en: '', samma: false, gata: '', pnr: '', ort: '', tel: '', epost: '', fler: [] },
  AVS = [
    ['ul', 'Uppdragsledare'],
    ['epost', 'Uppdragsledarens e-post'],
    ['tel', 'Uppdragsledarens telefon'],
  ];
const vald = new Set();
let agO = null,
  vant = null,
  forh = null,
  avAlla = false,
  avSort = 'nr';
const fy = { d: '', s: '08:00', f: 30, m: 120 };
const agv = o => ({ ...AG0, ...o.ag }),
  avi = (o, k = phase) => o.av?.[k] || {},
  mejl = s => /^[^\s@<>",;?&]+@[^\s@<>",;?&]+\.[^\s@<>",;?&.]{2,}$/.test(String(s || '').trim());
const agN = o =>
  [agv(o).fn, agv(o).en]
    .map(x => x.trim())
    .filter(Boolean)
    .join(' ');
const mott = o => {
  const g = agv(o),
    n = agN(o);
  return [
    { namn: n, gata: g.samma ? o.adr : g.gata, pnr: g.pnr, ort: g.ort, epost: g.epost },
    ...g.fler.map(x => ({ ...x, namn: x.namn.trim() || n })),
  ];
};
// kontaktpersonen, till exempel en förvaltare, ligger i o.ag.kon. Har den e-post går mejlen dit, och till ägaren bara om agm är ikryssat.
// Kontaktpersonen har ingen postadress, så brev går alltid till ägaren
const KON0 = { namn: '', titel: '', tel: '', epost: '', agm: false },
  konv = o => (agv(o).kon ? { ...KON0, ...agv(o).kon } : null),
  konN = o =>
    [konv(o)?.namn, konv(o)?.titel]
      .map(x => String(x || '').trim())
      .filter(Boolean)
      .join(', '),
  konM = o => mejl(konv(o)?.epost),
  konBara = o => konM(o) && !konv(o).agm;
const mejlM = o => [...(konM(o) ? [konv(o)] : []), ...mott(o).slice(konBara(o) ? 1 : 0)];
const viaA = (o, k = phase) => (mejlM(o).some(m => mejl(m.epost)) && avi(o, k).via !== 'post' ? 'e-post' : 'post');
const kanal = (o, k = phase) => {
  const e = viaA(o, k) === 'e-post',
    l = e ? mejlM(o) : mott(o);
  return { mail: l.filter(m => e && mejl(m.epost)), brev: l.filter(m => !(e && mejl(m.epost))) };
};
const avL = () => {
  const l = sorted().filter(o => avAlla || !/utförs ej|endast foto/.test(o.bes));
  const t = o =>
    (avSort === 'man' ? (manV(o) || '~').padStart(3, '0') : '') + (avi(o).datum || '9') + (avi(o).start || '9');
  return avSort === 'nr' ? l : l.sort((a, b) => (t(a) < t(b) ? -1 : t(a) > t(b) ? 1 : 0));
};
const tidS = a => `${a.datum || ''} ${a.start || ''}-${a.slut || ''}`,
  nuT = () => today() + 'T' + kl(new Date());
// brevtexten följer mallen Avisering FB. Fälten inom klammer fylls i per objekt
const brevD =
  k => `Med anledning av ${['kommande', 'pågående', 'avslutade'][tfBas(k)]} vibrationsalstrande markarbeten i projektet {projekt} är Videntes anlitade av {beställare} för att utföra {omfattning} ${tfNamn(k).toLowerCase()} av er fastighet enligt Svensk Standard SS 460 48 60. ${k ? 'Syftet är att fastställa om det har uppstått förändringar relaterade till markvibrationer sedan förbesiktningen.' : 'Efter avslutade markarbeten bokas nytt tillfälle för att fastställa om det uppstått förändringar relaterade till markvibrationer.'}

Tid för besiktning av er fastighet är den {datum} mellan kl {start}–{slut}.

{provtryckning}

Om ni inte har möjlighet att närvara, eller lösa så att någon anhörig eller granne närvarar, önskar vi att ni hör av er, företrädesvis via e-postadressen nedan.

Arbetet utförs fackmannamässigt av erfaren personal som kan identifiera sig med ID06.

Närvarande personal vid tillfället är: {besiktningsmän}

Eventuella frågor gällande besiktning eller justering av tid skickas till uppdragsledare {uppdragsledare} via {kontakt}.

Med vänlig hälsning

{uppdragsledare}
Videntes vibrations- och omgivningskontroll AB`;
const brevM = k => S.brev?.[k] ?? brevD(k),
  avsV = () => ({ ul: '', epost: '', tel: '', man1: '', man2: '', ...S.avs });
const ulK = s => [s.epost && 'e-post ' + s.epost, s.tel && 'telefon ' + s.tel].filter(Boolean).join(' eller ');
const brevV = (o, k) => {
  const a = avi(o, k),
    s = avsV();
  return {
    projekt: S.projekt.namn,
    beställare: S.projekt.best,
    omfattning: o.bes,
    datum: a.datum,
    start: a.start,
    slut: a.slut,
    provtryckning:
      o.prov === 'ska utföras'
        ? 'Vid samma tillfälle provtrycks rökkanalen. Vänligen ställ fram stege till sotaren.'
        : '',
    besiktningsmän: manT(o, k),
    uppdragsledare: s.ul,
    kontakt: ulK(s),
  };
};
// stycken som [text, fet], tomma stycken faller bort
const brevT = (o, k) => {
  const v = brevV(o, k);
  return brevM(k)
    .split(/\n\s*\n/)
    .map(s => [s.replace(/\{([^{}]*)\}/g, (m, f) => v[f] ?? m).trim(), s.includes('{datum}')])
    .filter(s => s[0]);
};
// mejlet slutar före hälsningsfrasen, Outlook lägger till hälsning och signatur
const utanH = l => {
  const i = l.findIndex(x => /^(med )?vänliga? hälsning/i.test(x[0]));
  return i < 0 ? l : l.slice(0, i);
};
const brevR = (o, k) => `${tfNamn(k)} ${o.fast}, ${o.adr}`,
  refN = o => [S.projekt.nr, o.nr].filter(Boolean).join('-');
const avP = (k = phase) => {
  const s = avsV(),
    m = [];
  if (!S.projekt.namn) m.push('projektnamn');
  if (!S.projekt.best) m.push('beställare');
  if (!s.ul) m.push('uppdragsledare');
  if (!mejl(s.epost)) m.push('uppdragsledarens e-post');
  if (!manA().length) m.push('besiktningsman');
  const t = brevM(k);
  if (!t.trim()) m.push('brevtext');
  const v = S.objs[0] ? brevV(S.objs[0], k) : {};
  for (const x of t.matchAll(/\{([^{}]*)\}/g)) if (!(x[1] in v)) m.push('okänt fält i brevtexten: ' + x[0]);
  for (const f of ['datum', 'start', 'slut']) if (!t.includes('{' + f + '}')) m.push('fältet {' + f + '} i brevtexten');
  return m;
};
const avM = (o, k = phase) => {
  const a = avi(o, k),
    m = [];
  if (!agN(o)) m.push('ägare');
  for (const [f, t] of [
    ['fast', 'fastighet'],
    ['adr', 'objektsadress'],
  ])
    if (!o[f]) m.push(t);
  if (!besAkt(o)) m.push('besiktningsomfattning under Karta (in- och utvändig, utvändig eller partiell)');
  for (const [f, t] of [
    ['datum', 'datum'],
    ['start', 'starttid'],
    ['slut', 'sluttid'],
  ])
    if (!a[f]) m.push(t);
  if (manA().length && !manT(o, k)) m.push(manV(o, k) ? 'namn på besiktningsman ' + manV(o, k) : 'besiktningsman');
  for (const b of kanal(o, k).brev)
    for (const [f, t] of [
      ['gata', 'gatuadress'],
      ['pnr', 'postnummer'],
      ['ort', 'postort'],
    ])
      if (!String(b[f] || '').trim() && !m.includes(t)) m.push(t);
  if ([...mott(o), konv(o)].some(x => x?.epost && !mejl(x.epost))) m.push('giltig e-postadress');
  return m;
};
// antalet följer de ifyllda namnen tills det ändras för hand
const manN = i => String(S.avs?.['man' + i] || '').trim(),
  manA = () =>
    Object.keys(S.avs || {})
      .filter(k => /^man\d+$/.test(k) && manN(k.slice(3)))
      .map(k => +k.slice(3))
      .sort((a, b) => a - b);
const antM = () => {
  const n = parseInt(S.avs?.antal);
  return n > 0 ? Math.min(20, n) : Math.max(1, manA().length);
};
const manF = () =>
  [
    ...AVS,
    ...Array.from({ length: Math.max(2, antM(), ...manA()) }, (_, i) => ['man' + (i + 1), 'Besiktningsman ' + (i + 1)]),
  ]
    .map(([k, t]) => fa(t, `id="b-${k}" data-b="${k}"`, avsV()[k]))
    .join('');
const manV = (o, k = phase) => avi(o, k).man || (manA().length === 1 ? String(manA()[0]) : ''),
  lista = l => (l.length > 2 ? l.slice(0, -1).join(', ') + ' och ' + l.at(-1) : l.join(' och '));
const manT = (o, k = phase) => {
  const v = manV(o, k);
  return v === '*' ? lista(manA().map(manN)) : v ? manN(v) : '';
};
const maC = o => {
  const v = manV(o),
    l = manA();
  return `<select data-v="${o.id}:man" aria-label="Besiktningsman, objekt ${esc(o.nr)}">${v ? '' : '<option value="">Välj</option>'}${v && v !== '*' && !l.includes(+v) ? `<option value="${esc(v)}" selected>Besiktningsman ${esc(v)}, namn saknas</option>` : ''}${l.map(i => `<option value="${i}"${v === String(i) ? ' selected' : ''}>${esc(manN(i))}</option>`).join('')}${l.length > 1 || v === '*' ? `<option value="*"${v === '*' ? ' selected' : ''}>Alla</option>` : ''}</select>`;
};
const dubb = o => {
  const a = avi(o),
    v = manV(o);
  return !a.datum || !a.start || !v
    ? []
    : S.objs
        .filter(x => {
          const b = avi(x),
            w = manV(x);
          return x !== o && b.datum === a.datum && b.start === a.start && w && (w === v || w === '*' || v === '*');
        })
        .map(x => x.nr);
};
const felT = a => a.start && a.slut && a.slut <= a.start;
// tiderna får överlappa, men inte fler starter samtidigt än det finns besiktningsmän
const krock = o => {
  const a = avi(o);
  if (!a.datum || !a.start) return 0;
  const n = S.objs.filter(x => avi(x).datum === a.datum && avi(x).start === a.start).length;
  return n > antM() ? n : 0;
};
const avSt = o => {
  const a = avi(o),
    m = avM(o),
    k = krock(o),
    d = S.prot[o.id]?.info?.[phase]?.datum,
    u = [];
  if (d) u.push(`<span class="mut">Besiktad ${esc(d)}</span>`);
  if (felT(a)) u.push('<span class="red">Sluttiden måste vara efter starttiden</span>');
  if (k)
    u.push(
      `<span class="red">${k} objekt startar ${esc(a.start)}, men det finns ${antM()} besiktningsm${antM() > 1 ? 'ä' : 'a'}n</span>`,
    );
  else if (dubb(o).length)
    u.push(`<span class="red">Samma besiktningsman och starttid som objekt ${esc(dubb(o).join(', '))}</span>`);
  if (a.nar && a.sk !== tidS(a)) u.push(`<span class="red">Tiden är ändrad efter utskicket. Avisera igen.</span>`);
  else if (a.nar && a.skm && a.skm !== manT(o))
    u.push(`<span class="red">Besiktningsmannen är bytt, utskicket nämner ${esc(a.skm)}</span>`);
  if (a.del && a.del.sk === tidS(a))
    u.push(
      `<span class="red">${a.del.typ === 'brev' ? 'Brevet är utskickat, mejlet återstår' : 'Mejlet är utskickat, brevet återstår'}</span>`,
    );
  if (m.length && !a.nar && !d) u.push(`<span class="mut">Saknas: ${esc(m.join(', '))}</span>`);
  return u.map(x => `<small>${x}</small>`).join('<br>');
};
const avN = () => {
  const l = avL(),
    n = f => l.filter(f).length;
  return `${n(o => avi(o).datum && avi(o).start && avi(o).slut)} av ${l.length} objekt har tid, ${n(o => avi(o).nar)} av ${l.length} är aviserade.`;
};
const agC = o => {
  const g = agv(o),
    f = g.fler.length;
  return `<button class="lank" data-ag="${o.id}" aria-expanded="${agO === o.id}">${esc(agN(o) || (S.ark ? 'Ägare saknas' : 'Lägg till ägare'))}</button><br><small class="mut">${esc([g.epost, g.tel].filter(Boolean).join(', '))}${f ? `${g.epost || g.tel ? '<br>' : ''}+ ${f} ${f > 1 ? 'adresser' : 'adress'}` : ''}${konv(o) ? `<br>Kontakt: ${esc(konN(o) || konv(o).epost || konv(o).tel || 'uppgifter saknas')}` : ''}</small>`;
};
const viC = o => {
  const har = mejlM(o).some(m => mejl(m.epost)),
    v = viaA(o),
    k = kanal(o);
  return `<select data-v="${o.id}:via" aria-label="Utskick via, objekt ${esc(o.nr)}"><option${v === 'post' ? ' selected' : ''}>post</option><option${v === 'e-post' ? ' selected' : ''}${har ? '' : ' disabled'}>e-post</option></select>${k.mail.length && k.brev.length ? `<br><small class="mut">${k.mail.length} mejl och ${k.brev.length} brev</small>` : ''}${k.mail.length ? `<button data-ml="${o.id}" style="margin-top:6px">Öppna mejl</button>` : ''}`;
};
const fa = (t, da, v, x = '') =>
  `<label class="fld">${t}<input ${da} value="${esc(v)}" autocomplete="off" ${x}></label>`;
const konT = o => {
  const k = konv(o);
  if (k.epost.trim() && !konM(o)) return '<span class="red">Adressen ser inte ut som en e-postadress.</span>';
  if (!konM(o)) return 'Utan e-post går allt till ägaren, och kontaktpersonen står bara i protokollet.';
  const t = k.agm ? 'både kontaktpersonen och ägaren' : 'kontaktpersonen, inte till ägaren';
  return viaA(o) === 'post'
    ? `Aviseringen går med post till ägaren, eftersom Utskick via är post. Protokollet mejlas till ${t}.`
    : `Avisering och protokoll går till ${t}.`;
};
const konF = o => {
  const k = konv(o);
  return k
    ? `<div class="box"><div class="row sp"><h3>Kontaktperson</h3><button data-kd="${o.id}">Ta bort kontaktpersonen</button></div><div class="inf">${[
        ['namn', 'Namn'],
        ['titel', 'Titel, till exempel förvaltare'],
        ['tel', 'Telefon', 'type="tel"'],
        ['epost', 'E-post', 'type="email"'],
      ]
        .map(([f, t, x = '']) => fa(t, `id="kon-${f}" data-kf="${o.id}:${f}"`, k[f], x + ' maxlength="60"'))
        .join('')}</div>
<label class="chk"><input type="checkbox" id="kon-agm" data-kf="${o.id}:agm"${k.agm ? ' checked' : ''}>Skicka även till ägaren</label><p class="mut" id="kon-t">${konT(o)}</p></div>`
    : '';
};
const agF = o => {
  const g = agv(o),
    f = (k, t, x) => fa(t, `id="g-${k}" data-g="${o.id}:${k}"`, g[k], x);
  return `<tr class="agr"><td colspan="9"><h3>Ägare till ${esc([o.fast, o.adr].filter(Boolean).join(', ') || 'objekt ' + o.nr)}</h3><div class="inf">${f('fn', 'Förnamn eller företag')}${f('en', 'Efternamn')}${f('tel', 'Telefon', 'type="tel"')}${f('epost', 'E-post', 'type="email"')}</div>
<label class="chk"><input type="checkbox" id="g-samma" data-g="${o.id}:samma"${g.samma ? ' checked' : ''}>Samma som objektsadress${o.adr ? ' (' + esc(o.adr) + ')' : ''}</label><div class="inf" style="margin-top:4px">${g.samma ? '' : f('gata', 'Gatuadress')}${f('pnr', 'Postnummer', 'inputmode="numeric"')}${f('ort', 'Postort')}</div>
${g.fler
  .map(
    (x, i) =>
      `<div class="box"><div class="row sp"><h3>Ytterligare adress${g.fler.length > 1 ? ' ' + (i + 1) : ''}</h3><button data-xd="${o.id}:${i}">Ta bort adressen</button></div><div class="inf">${[
        ['namn', 'Namn, om annat än ägaren'],
        ['gata', 'Gatuadress'],
        ['pnr', 'Postnummer'],
        ['ort', 'Postort'],
        ['epost', 'E-post'],
      ]
        .map(([k, t]) => fa(t, `id="x-${i}-${k}" data-x="${o.id}:${i}:${k}"`, x[k]))
        .join('')}</div></div>`,
  )
  .join('')}${konF(o)}
<div class="row" style="margin-top:14px"><button class="pri" data-ag="${o.id}">Klar</button>${g.kon ? '' : `<button data-kn="${o.id}">Lägg till kontaktperson</button>`}<button data-xn="${o.id}">Lägg till ytterligare adress</button></div></td></tr>`;
};
const vAv = () => {
  if (!S.objs.length) return '<h2>Inga objekt att avisera</h2><p>Lägg först till ett objekt på kartan.</p>';
  const l = avL(),
    dolda = S.objs.filter(o => /utförs ej|endast foto/.test(o.bes)).length,
    mp = avP(),
    H = ['', 'Objekt', 'Ägare', 'Datum', 'Starttid', 'Sluttid', 'Besiktningsman', 'Utskick via', 'Utskickat'],
    sk = tfNamn(phase).toLowerCase(),
    pjm = !S.projekt.namn || !S.projekt.best;
  const inp = (o, f, ty, t) =>
    `<input type="${ty}" data-v="${o.id}:${f}" value="${esc(avi(o)[f])}" aria-label="${t}, objekt ${esc(o.nr)}">`;
  return `<div class="row sp"><div><h2>Avisering av ${sk}</h2><p class="mut" id="avn" style="margin-top:4px">${avN()}</p></div><div class="seg" role="group" aria-label="Skede">${segs(1)}</div></div>
${vant ? `<div class="box"><p>${vant.typ === 'brev' ? `Brev till objekt ${esc(vant.nr)} är skapade. Markera dem som utskickade när de är postade.` : `Mejlet till objekt ${esc(vant.nr)} är öppnat i ditt mejlprogram.${vant.kop ? ' <b>Brevtexten är kopierad, klistra in den i mejlet med Ctrl+V.</b>' : ''} Markera det som utskickat när du har skickat det.`}</p><div class="row" style="margin-top:10px"><button class="pri" data-a="avklar">Markera som utskickat nu</button><button data-a="avinte">Inte än</button></div></div>` : ''}
<div id="avp">${avPh()}</div>
${pjm ? pjBox(true) : ''}
<details${mp.some(x => /uppdrag|besiktningsman/.test(x)) ? ' open' : ''}><summary>Avsändare och besiktningsmän</summary><div class="inf" id="avsf">${manF()}</div></details>
<details id="brevd"><summary>Brevtext för ${sk}</summary><p class="mut" style="margin:6px 0">Texten används i både brev och mejl. Fälten inom klammer fylls i för varje objekt. {provtryckning} blir en text om provtryckning och stege till sotaren när provtryckning ska utföras, annars försvinner den.</p><textarea class="brevt" id="brevt" data-bt="1" aria-label="Brevtext">${esc(brevM(phase))}</textarea><button data-a="brevres" style="margin-top:8px">Återställ texten</button></details>
<details id="fylld"${fy.o ? ' open' : ''}><summary>Fyll i tider för flera objekt</summary><p class="mut" style="margin:6px 0 0">Lika många objekt som besiktningsmän får samma starttid. Nästa omgång startar efter förskjutningen. Tiderna får överlappa. Objekten fördelas på besiktningsmännen i listans ordning, och du kan byta person i listan.</p><div class="inf">${fa('Datum', 'type="date" data-fy="d"', fy.d)}${fa('Första starttid', 'type="time" data-fy="s"', fy.s)}${fa('Antal besiktningsmän', 'type="number" min="1" max="20" data-fy="a"', antM())}${fa('Förskjutning av starttid (minuter)', 'type="number" min="5" max="600" data-fy="f"', fy.f)}${fa('Tid per objekt (minuter)', 'type="number" min="5" max="600" data-fy="m"', fy.m)}</div><button data-a="avfyll">Fyll i för markerade</button></details>
${forh ? `<div class="box" id="forh">${forhI()}</div>` : ''}
<div class="row sp" style="margin-top:18px"><div class="row"><button data-a="forh">Förhandsgranska</button><button class="pri" data-a="avbrev">Skapa brev för markerade (PDF)</button><button data-a="avmark">Markera som utskickade</button></div><div class="row">${dolda ? `<label class="chk"><input type="checkbox" id="avalla"${avAlla ? ' checked' : ''}>Visa ${dolda} utan besiktning</label>` : ''}<label class="row">Sortera <select id="avsort" style="width:auto"><option value="nr"${avSort === 'nr' ? ' selected' : ''}>efter nummer</option><option value="tid"${avSort === 'tid' ? ' selected' : ''}>efter tid</option><option value="man"${avSort === 'man' ? ' selected' : ''}>efter besiktningsman</option></select></label></div></div>
${
  l.length
    ? `<div class="scroll"><table class="stack avt"><thead><tr><th><input type="checkbox" id="avsam" aria-label="Markera alla"${l.every(o => vald.has(o.id)) ? ' checked' : ''}></th>${H.slice(
        1,
      )
        .map(x => `<th>${x}</th>`)
        .join(
          '',
        )}</tr></thead><tbody>${l.map(o => `<tr>${[`<input type="checkbox" data-va="${o.id}" aria-label="Markera objekt ${esc(o.nr)}"${vald.has(o.id) ? ' checked' : ''}>`, `<b>${esc(o.nr)}</b> ${esc([o.fast, o.adr].filter(Boolean).join(', ') || 'Adress saknas')}<div id="st-${o.id}">${avSt(o)}</div>`, `<div id="an-${o.id}">${agC(o)}</div>`, inp(o, 'datum', 'date', 'Datum'), inp(o, 'start', 'time', 'Starttid'), inp(o, 'slut', 'time', 'Sluttid'), `<div class="ma" id="ma-${o.id}">${maC(o)}</div>`, `<div id="vi-${o.id}">${viC(o)}</div>`, inp(o, 'nar', 'datetime-local', 'Utskickat')].map((v, i) => `<td data-l="${H[i] || 'Markera'}">${i === 1 ? `<div>${v}</div>` : v}</td>`).join('')}</tr>${agO === o.id ? agF(o) : ''}`).join('')}</tbody></table></div>`
    : '<p class="mut" style="margin-top:14px">Inga objekt ska besiktas.</p>'
}`;
};
// förhandsgranskning: samma text som brevet och mejlet, inget sparas eller skickas
const forhI = () => {
  const l = avL();
  let o = l.find(x => x.id === forh);
  if (!o) {
    o = l.find(x => vald.has(x.id)) || l[0];
    if (!o) return '';
    forh = o.id;
  }
  const k = kanal(o),
    m = [...avP(), ...avM(o)],
    ad = x => [x.namn, x.gata, [x.pnr, x.ort].filter(Boolean).join(' ')].filter(Boolean).map(esc).join('<br>');
  return `<div class="row sp" style="align-items:end"><label class="fld" style="flex:1 1 260px;max-width:460px">Förhandsgranska utskicket till<select id="forhs">${l.map(x => `<option value="${x.id}"${x === o ? ' selected' : ''}>${esc(x.nr)}, ${esc(agN(x) || x.adr || 'ägare saknas')}</option>`).join('')}</select></label><button data-a="forhx">Stäng</button></div>
${m.length ? `<p class="warn">Saknas: ${esc(m.join(', '))}.</p>` : ''}${felT(avi(o)) ? '<p class="warn">Sluttiden måste vara efter starttiden.</p>' : ''}
<p class="mut" style="margin-top:8px">${k.mail.length ? `Mejl till ${esc(k.mail.map(x => x.epost).join(', '))}. Ämne: ${esc(brevR(o, phase) + ' (' + refN(o) + ')')}. Mejlet börjar med Hej! och har samma text som brevet, utan hälsning och signatur. Dem lägger Outlook till.` : ''}${k.mail.length && k.brev.length ? '<br>' : ''}${k.brev.length ? `${k.brev.length > 1 ? k.brev.length + ' brev' : 'Brev'} med post. Datumet blir dagen du skapar brevet.` : ''}</p>
<div class="brevf"><div class="row sp" style="align-items:start"><div>${esc(refN(o))}<br>${today()}</div><div>${k.brev.length ? ad(k.brev[0]) : ''}</div></div><h3>${esc(brevR(o, phase))}</h3>${brevT(
    o,
    phase,
  )
    .map(([t, b]) => `<p>${b ? `<b>${esc(t)}</b>` : esc(t)}</p>`)
    .join('')}</div>`;
};
const avPh = () => {
  const m = avP();
  return m.length ? `<p class="warn">Fyll i innan du skapar utskick: ${esc(m.join(', '))}.</p>` : '';
};
const avUpp = () => {
  for (const o of avL()) {
    const e = $('#st-' + o.id);
    if (e) e.innerHTML = avSt(o);
    const s = $('#ma-' + o.id);
    if (s && !s.contains(document.activeElement)) s.innerHTML = maC(o);
  }
  if ($('#kon-t') && get(agO)) $('#kon-t').innerHTML = konT(get(agO));
  $('#avn').textContent = avN();
  $('#avp').innerHTML = avPh();
  const f = $('#forh');
  if (f && !f.contains(document.activeElement)) f.innerHTML = forhI();
};
const valda = () => {
  const l = avL().filter(o => vald.has(o.id));
  if (!l.length) toast('Markera objekt i listan först.');
  return l;
};
// inget skickas till en ägare med luckor eller fel tid
const avHinder = l => {
  const p = avP();
  if (p.length) {
    toast('Fyll först i: ' + p.join(', ') + '.');
    return true;
  }
  const f = l.filter(o => avM(o).length || felT(avi(o)));
  if (f.length) {
    toast(`Komplettera först objekt ${f.map(o => o.nr).join(', ')}. Det som saknas står i listan.`);
    return true;
  }
  return false;
};
const brevPdf = async l => {
  const d = nyPdf(),
    lg = await logo();
  let n = 0;
  for (const o of l)
    for (const m of kanal(o).brev) {
      if (n++) d.addPage();
      d.addImage(lg, 'JPEG', 30, 15, 39, 5.32, 'lg');
      txt(d, [m.namn, m.gata, m.pnr + ' ' + m.ort].join('\n'), 116, 47, { s: 10.5, w: 75 });
      txt(d, refN(o) + '\n' + today(), 30, 47, { s: 10.5 });
      let y = 92;
      const rad = (t, b, s, h) => {
        d.setFont('helvetica', b ? 'bold' : 'normal');
        d.setFontSize(s);
        d.setTextColor(...BL);
        for (const q of d.splitTextToSize(t, 148)) {
          if (y > 272) {
            d.addPage();
            y = 30;
          }
          d.text(q, 30, y);
          y += h;
        }
      };
      rad(brevR(o, phase), 1, 14, 6.5);
      y += 3;
      for (const [t, b] of brevT(o, phase)) {
        rad(t, b, 10.5, 5.1);
        y += 3.4;
      }
    }
  const s = d.getNumberOfPages();
  for (let i = 1; i <= s; i++) {
    d.setPage(i);
    txt(d, 'VIDENTES AB    Grännavägen 22 C    561 34 Huskvarna    videntes.se    010 182 35 00', 105, 286, {
      s: 8,
      c: GR,
      a: 'center',
    });
  }
  const A1 = tfKort(phase);
  return [
    d,
    fname(l.length === 1 ? refN(l[0]) : S.projekt.nr, 'Avisering ' + A1, ymd()) + '.pdf',
    n === 1 ? 'Brevet är klart' : n + ' brev är klara',
  ];
};
const kopiera = async t => {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    const a = document.createElement('textarea');
    a.value = t;
    document.body.append(a);
    a.select();
    const ok = document.execCommand('copy');
    a.remove();
    return ok;
  }
};
const paWin = () => /Win/.test(navigator.platform);
const mailto = (till, amne, text) => {
  const e = encodeURIComponent;
  return (
    'mailto:' +
    till.map(x => e(x.trim()).replace('%40', '@')).join(',') +
    '?subject=' +
    e(amne) +
    (text ? '&body=' + e(text.replace(/\n/g, '\r\n')) : '')
  );
};
// Windows öppnar inte mejllänkar över cirka 2000 tecken, då kopieras texten i stället
const oppnaMejl = async id => {
  const o = get(id);
  if (avHinder([o])) return;
  const { mail } = kanal(o),
    t =
      'Hej!\n\n' +
      utanH(brevT(o, phase))
        .map(x => x[0])
        .join('\n\n'),
    till = mail.map(m => m.epost),
    am = brevR(o, phase) + ' (' + refN(o) + ')',
    hel = mailto(till, am, t),
    lang = paWin() && hel.length > 1950;
  if (lang && !(await kopiera(t))) {
    toast('Brevtexten kunde inte kopieras. Skapa ett brev i stället genom att välja post.');
    return;
  }
  const a = document.createElement('a');
  a.href = lang ? mailto(till, am) : hel;
  a.click();
  vant = { typ: 'mejl', ids: [id], nr: o.nr, k: phase, kop: lang };
  render();
  scrollTo(0, 0);
};
const utsk = (l, k, typ) => {
  keep();
  const halv = [];
  for (const o of l) {
    const a = ((o.av ??= {})[k] ??= {}),
      q = kanal(o, k);
    a.via = viaA(o, k);
    if (typ && q.mail.length && q.brev.length && !(a.del && a.del.typ !== typ && a.del.sk === tidS(a))) {
      a.del = { typ, sk: tidS(a) };
      halv.push(o.nr);
      continue;
    }
    delete a.del;
    a.nar = nuT();
    a.sk = tidS(a);
    a.skm = manT(o, k);
  }
  save();
  render();
  const n = l.filter(o => !halv.includes(o.nr)).map(o => o.nr);
  toast(
    [
      n.length && `Utskickat: objekt ${n.join(', ')}.`,
      halv.length && `${typ === 'brev' ? 'Mejlet' : 'Brevet'} återstår för objekt ${halv.join(', ')}.`,
    ]
      .filter(Boolean)
      .join(' '),
    true,
  );
};
const planT = o => {
  const a = avi(o);
  return a.datum
    ? `<p class="mut" style="margin:0 0 12px">Planerad ${esc(a.datum)}${a.start ? ' kl ' + esc(a.start) + (a.slut ? '–' + esc(a.slut) : '') : ''}${manT(o) ? ', ' + esc(manT(o)) : ''}${a.nar ? ', aviserad ' + esc(a.nar.replace('T', ' kl ')) : ', inte aviserad'}.</p>`
    : '';
};

/* riskanalysrapport i Word. Mallen byggs in av verktyg/rapportmall.py */
