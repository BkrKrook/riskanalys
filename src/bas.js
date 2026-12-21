const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
/*CALC*/
// Faktorer ur fastighetslistan. und: [schakt/pålning, packning, sprängning V10]
const F = {
  und: {
    lera: [9, 6, 18],
    silt: [9, 6, 18],
    sand: [9, 6, 18],
    grus: [9, 6, 18],
    morän: [12, 9, 35],
    berg: [15, 12, 70],
  },
  typ: {
    villa: 1,
    flerbostadshus: 1,
    kontor: 1.2,
    industri: 1.2,
    bro: 1.7,
    kaj: 1.7,
    kyrka: 0.65,
    museum: 0.65,
    'historisk byggnad': 0.5,
    ruin: 0.5,
  },
  fas: {
    trä: 1,
    tegel: 1,
    puts: 0.75,
    'reverterad puts': 0.75,
    kalksandsten: 0.65,
    lättbetong: 0.75,
    fasadskivor: 1,
    putsskivor: 1,
    hängtegel: 1,
    'armerad betong': 1.2,
    'oarmerad betong': 1,
    betonghålsten: 1,
    lättklinkerbetong: 1,
    stål: 1.2,
  },
  grk: { platta: 0.6, 'mantelburna pålar': 0.8, 'spetsburna pålar': 1 },
  kan: { '-': 1, kakelugn: 0.65, stuckatur: 0.65, lättbetong: 0.75 },
};
const calc = o => {
  const g = F.und[o.und] || [NaN, NaN, NaN],
    b = F.typ[o.typ],
    m = F.fas[o.fas],
    k = F.grk[o.grk],
    d = F.kan[o.kan],
    st = o.satt ? 0.8 : 1;
  return { s: g[0] * b * m * k * d * st, p: g[1] * b * m * k * d * st, v: g[2] * b * m * d * st, g, b, m, k, d, st };
};
const rnd = (x, n = 1) =>
  Number.isNaN(x) ? '–' : (Math.round((x + 1e-9) * 10 ** n) / 10 ** n).toFixed(n).replace('.', ',');
/*END*/
const L = {
  sak: ['bedömd', 'fastställd på plats', 'fastställd genom mätning'],
  bjk: ['som stommen', 'trä', 'betong', 'lättbetong'],
  stom: ['trä', 'betong', 'tegel'],
  grl: ['platta på mark', 'källare', 'krypgrund', 'torpargrund', 'naturstensgrund', 'plintar'],
  sko: ['-', 'murad', 'plåt/stål'],
  prov: ['utförs ej', 'okulär', 'ska utföras'],
  bes: ['in- och utvändig', 'utvändig', 'partiell', 'endast foto', 'utförs ej'],
  mat: ['utförs ej', 'vertikal mätning', 'triaxiell mätning'],
};
for (const k in F) L[k] = Object.keys(F[k]);
const N = {
  sak: 'Undergrunden är',
  nr: 'Nummer',
  fast: 'Fastighet',
  adr: 'Objektsadress',
  typ: 'Byggnadstyp',
  und: 'Undergrund',
  stom: 'Stomme',
  fas: 'Fasad',
  grl: 'Grundläggning',
  grk: 'Grundkonstruktion',
  sko: 'Skorsten',
  kan: 'Känslig byggnadsdel',
  satt: 'Sättningsskador',
  prov: 'Provtryckning',
  bes: 'Besiktning',
  mat: 'Vibrationsmätning',
};
const P = [
  ['Förbesiktning', '#111111'],
  ['Mellanbesiktning', '#0a8030'],
  ['Efterbesiktning', '#d4141c'],
];
/* tillfällen: 0 förbesiktning, 1 mellanbesiktning, 1.01 mellanbesiktning 2, 1.02 mellanbesiktning 3 osv, 2 efterbesiktning.
   Nycklarna ligger i ordning, så m.p<=phase fungerar som förut och äldre filer behöver inte göras om */
const TFF = [
    ['#0a8030', 'grönt', 'grön'],
    ['#1f5fbf', 'blått', 'blå'],
    ['#e07b00', 'orange', 'orange'],
    ['#7a4a1f', 'brunt', 'brun'],
    ['#00838f', 'turkost', 'turkos'],
    ['#c2185b', 'rosa', 'rosa'],
  ],
  TFMAX = TFF.length,
  tfBas = k => (k < 1 ? 0 : k < 2 ? 1 : 2),
  tfMbN = k => (k === 1 ? 1 : Math.round((k - 1) * 100) + 1),
  tfMbK = n => (n === 1 ? 1 : (99 + n) / 100),
  tfExtra = k => tfBas(k) === 1 && tfMbN(k) > 1,
  tfFarg = k => (tfBas(k) === 1 ? TFF[tfMbN(k) - 1]?.[0] : P[tfBas(k)][1]) || P[1][1],
  tfFn = (k, adj) =>
    tfBas(k) === 1
      ? (TFF[tfMbN(k) - 1] || TFF[0])[adj ? 2 : 1]
      : [['svart', 'svart'], 0, ['rött', 'röd']][tfBas(k)][adj ? 1 : 0],
  tfNamn = k => P[tfBas(k)][0] + (tfExtra(k) ? ' ' + tfMbN(k) : ''),
  tfBest = k =>
    tfExtra(k)
      ? 'mellanbesiktning ' + tfMbN(k)
      : ['förbesiktningen', 'mellanbesiktningen', 'efterbesiktningen'][tfBas(k)],
  tfKort = k => ['FB', 'MB', 'EB'][tfBas(k)] + (tfExtra(k) ? tfMbN(k) : ''),
  tfAnt = () => {
    let n = Math.max(1, S.projekt.mb | 0);
    const f = k => {
      k = +k;
      if (k > 1 && k < 2) n = Math.max(n, tfMbN(k));
    };
    for (const id in S.prot) for (const k in S.prot[id]?.info || {}) f(k);
    for (const o of S.objs) for (const k in o.av || {}) f(k);
    return Math.min(n, TFMAX);
  },
  tfLista = () => [0, ...Array.from({ length: tfAnt() }, (_, i) => tfMbK(i + 1)), 2],
  tfSist = info =>
    Object.keys(info || {})
      .map(Number)
      .filter(k => info[k]?.datum)
      .sort((a, b) => b - a)[0],
  tfTom = k =>
    !Object.values(S.prot).some(
      p =>
        p?.info?.[k] ||
        [...(p?.fas || []).map(f => f.marks), ...(p?.rooms || []).flatMap(q => Object.values(q.c))]
          .flat()
          .some(m => m?.p === k),
    ) && !S.objs.some(o => o.av?.[k]);
const C = {
  0: 'ingen anmärkning',
  H: 'hårfin spricka, under 0,5 mm',
  F: 'fin spricka, 0,5–1,0 mm',
  M: 'medelgrov spricka, 1,0–2,0 mm',
  G: 'grov spricka, 2,0–4,0 mm',
  S: 'stor spricka, över 4,0 mm',
  LM: 'löst material',
  NM: 'nedfallet material',
  FS: 'fogsprickor',
  UF: 'urfallna fogar',
  B: 'bomt material',
  FL: 'avflagning',
  KR: 'krackelering',
  VS: 'vatten- eller fuktskada',
  TS: 'tork- eller krympspricka',
  L: 'lagning',
  D: 'dolt',
  DD: 'delvis dolt',
  ET: 'ej tillgängligt',
  GG: 'genomgående spricka',
  NÄT: 'nätverk av korsande sprickor',
  SER: 'serie av sprickor i samma riktning',
  BL: 'blåsbildning',
  KS: 'söndervittrade stenar',
  KOND: 'kondensskador',
  T: 'tapetskada eller spricka',
  TL: 'tapet loss',
  DR: 'dragning i tapet eller väv',
  K: 'kakel',
  P: 'panel',
  STV: 'spräckt tvättställ',
  SWC: 'spräckt wc-stol',
  UU: 'under uppförande eller reparation',
  GEN: 'generellt',
  ANV: 'anvisning',
  X: 'spräckt platta',
  'X i': 'spräckt glasruta, inner',
  'X m': 'spräckt glasruta, mellan',
  'X y': 'spräckt glasruta, ytter',
  'X s': 'glasruta saknas',
  sb: 'skorstensbeslag skadat',
  sbr: 'skorstensbeslag sönderrostat',
  R: 'rökutslag vid täthetsprovning',
  Rep: 'reparerad',
};
const SY = {
  pil: 'spricka i vägg- eller takvinkel',
  urfall: 'urfall ur spricka',
  skymd: 'skymd yta',
  saknas: 'yta som saknas',
  tegel: 'sprucken tegelsten',
  otat: 'otäthet i skiljevägg mellan kanaler',
};
// symbolens streck, samma i skärmbild, PDF och teckenförklaring
const segm = m => {
  const [[x, y], [u, v]] = m.pts,
    B = [
      [x, y, u, y],
      [u, y, u, v],
      [u, v, x, v],
      [x, v, x, y],
    ],
    cx = (x + u) / 2,
    cy = (y + v) / 2,
    a = Math.atan2(v - y, u - x),
    l = Math.hypot(u - x, v - y),
    q = l * (m.s === 'pil' ? 0.3 : 0.2),
    w = t => [q * Math.cos(a + t), q * Math.sin(a + t)];
  if (m.s === 'pil') return [[x, y, u, v], ...[2.6, -2.6].map(t => [u, v, u + w(t)[0], v + w(t)[1]])];
  if (m.s === 'urfall')
    return [[x, y, u, v], ...[0.785, -0.785].map(t => [cx - w(t)[0], cy - w(t)[1], cx + w(t)[0], cy + w(t)[1]])];
  return m.s === 'saknas'
    ? [...B, [x, y, u, v], [u, y, x, v]]
    : m.s === 'tegel'
      ? [...B, [cx, y, cx, v]]
      : m.s === 'otat'
        ? [[x, y, u, v]]
        : B;
};
const dashed = m => m.s === 'skymd' || m.s === 'otat';
const symAt = (s, x, y, w, h) => ({
  p: 0,
  t: 's',
  s,
  pts:
    s === 'urfall'
      ? [
          [x + w / 2, y],
          [x + w / 2, y + h],
        ]
      : s === 'pil' || s === 'otat'
        ? [
            [x, y + h / 2],
            [x + w, y + h / 2],
          ]
        : [
            [x, y],
            [x + w, y + h],
          ],
});
/* rumsbeteckningar enligt standardens tabell 4 (Eriks foto). Egna beteckningar ligger i S.rumsb och får inte krocka med dessa */
const RUM = [
  ['A', 'Arbetsrum'],
  ['AL', 'Allrum'],
  ['B', 'Badrum'],
  ['BA', 'Bastu'],
  ['BLK', 'Balkong'],
  ['C', 'Cykelrum'],
  ['D', 'Dusch'],
  ['E', 'Entré'],
  ['F', 'Förråd'],
  ['G', 'Gillestuga'],
  ['GA', 'Garage'],
  ['H', 'Hall'],
  ['HO', 'Hobbyrum'],
  ['K', 'Kök'],
  ['KA', 'Kapprum'],
  ['KLK', 'Klädkammare'],
  ['KN', 'Kontor'],
  ['KO', 'Korridor'],
  ['M', 'Matrum/plats'],
  ['MA', 'Mangelrum'],
  ['MK', 'Matkällare'],
  ['OM', 'Omklädningsrum'],
  ['P', 'Passage'],
  ['PA', 'Pannrum'],
  ['S', 'Sovrum'],
  ['SK', 'Skyddsrum'],
  ['T', 'Tvättrum'],
  ['TO', 'Torkrum'],
  ['TR', 'Trapphus'],
  ['TST', 'Tvättstuga'],
  ['TV', 'TV-rum'],
  ['V', 'Vardagsrum'],
  ['VE', 'Verkstad'],
];
const rumsb = () => (S.rumsb ??= []),
  rsym = s =>
    String(s || '')
      .toUpperCase()
      .replace(/[^A-ZÅÄÖ0-9]/g, '')
      .slice(0, 4);
const ebFel = (e, i) =>
  !e.s
    ? ''
    : RUM.some(x => x[0] === e.s)
      ? 'Finns redan i standarden.'
      : rumsb().some((x, j) => j < i && x.s === e.s)
        ? 'Finns redan bland de egna.'
        : '';
const allaRum = () => [
    ...RUM,
    ...rumsb()
      .filter((e, i) => e.s && e.b.trim() && !ebFel(e, i))
      .map(e => [e.s, e.b.trim()]),
  ],
  rumB = s => allaRum().find(x => x[0] === s)?.[1] || '';
const rbSel = r =>
  `<select data-rb="${r.id}" aria-label="Beteckning, ${esc(r.namn)}"><option value="">Beteckning</option>${allaRum()
    .map(([s, b]) => `<option value="${esc(s)}"${s === r.bet ? ' selected' : ''}>${esc(s)} ${esc(b)}</option>`)
    .join('')}${r.bet && !rumB(r.bet) ? `<option selected>${esc(r.bet)}</option>` : ''}</select>`;
const ebBox = () =>
  `<details id="ebd" style="margin:10px 0"${rumsb().some((e, i) => ebFel(e, i)) ? ' open' : ''}><summary>Egna rumsbeteckningar (${rumsb().length})</summary><p class="mut" style="margin:6px 0">Använd egna beteckningar för utrymmen som saknas i standarden. De får inte gå att förväxla med standardens. Egna beteckningar följer med till nya projekt.</p>${rumsb()
    .map(
      (e, i) =>
        `<div class="row" style="align-items:end;margin-top:8px"><label class="fld" style="flex:0 0 110px">Beteckning<input data-eb="${i}:s" value="${esc(e.s)}" maxlength="4" autocomplete="off" autocapitalize="characters"></label><label class="fld" style="flex:1 1 200px">Betydelse<input data-eb="${i}:b" value="${esc(e.b)}" maxlength="30" autocomplete="off"></label><button data-ebd="${i}">Ta bort</button></div><p class="red" id="ebf-${i}" style="margin:4px 0">${ebFel(e, i)}</p>`,
    )
    .join('')}<button data-ebn="1" style="margin-top:8px">Lägg till egen beteckning</button></details>`;
const SIDES = [
  ['tak', 'Tak'],
  ['v1', 'Vägg 1'],
  ['v2', 'Vägg 2'],
  ['v3', 'Vägg 3'],
  ['v4', 'Vägg 4'],
  ['golv', 'Golv'],
];
const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const today = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
const O = (id, nr, fast, adr, x, y, r = {}) => ({
  id,
  nr,
  fast,
  adr,
  x,
  y,
  foto: null,
  typ: '',
  und: '',
  stom: '',
  fas: '',
  grl: '',
  grk: '',
  sko: '-',
  kan: '-',
  satt: false,
  prov: 'utförs ej',
  bes: '',
  mat: 'utförs ej',
  sak: 'bedömd',
  bjk: 'som stommen',
  ...r,
});
const blank = () => ({
  v: 2,
  projekt: { nr: '', namn: '', sign: '', best: '', entr: '', anl: '' },
  bg: null,
  work: { sch: [], ber: [] },
  rad: { ...START },
  objs: [],
  orsak: {},
  versions: [],
  prot: {},
  logg: [],
  avs: {},
  brev: {},
});
const START = { b: 30, s: 50, p: 100 };
let S = blank(),
  tab = 'hem',
  sel = null,
  mode = null,
  zoom = innerWidth < 600 ? 1.8 : 1,
  po = null,
  phase = 0,
  hist = null,
  tt,
  st,
  dbp;
const zones = { b: true, s: true, p: true };
let pts = [];
