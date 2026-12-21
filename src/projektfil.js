/* projektfil: alla äldre filer med v:2 ska gå att öppna, saknade fält fylls i av nor */
const FRI = new Set([
  'nr',
  'fast',
  'adr',
  'namn',
  'sign',
  'best',
  'entr',
  'anl',
  'mot',
  'anm',
  'narv',
  'vader',
  'temp',
  'orsak',
  'logg',
  'titel',
  'fn',
  'en',
  'gata',
  'pnr',
  'ort',
  'tel',
  'epost',
  'man1',
  'man2',
  'ul',
  'brev',
  'rap',
  'kom',
  'rumsb',
]);
const okej = (v, k) =>
  typeof v === 'string'
    ? FRI.has(k) || /^man\d+$|^skm$/.test(k) || !/[<>"\0]/.test(v)
    : !v ||
      typeof v !== 'object' ||
      (Array.isArray(v)
        ? v.every(x => okej(x, k))
        : Object.entries(v).every(
            ([a, x]) => !/[<>"]/.test(a) && okej(x, a !== 'id' && /^(orsak|brev|rap|rumsb)$/.test(k) ? k : a),
          ));
const giltig = s =>
  s?.v === 2 &&
  !!s.projekt &&
  ['objs', 'versions', 'logg'].every(k => Array.isArray(s[k])) &&
  s.objs.every(o => o?.id && typeof o.nr === 'string') &&
  okej(s);
const nor = s => {
  const b = blank();
  return {
    ...b,
    ...s,
    bg: s.bg?.src === 'etapp5' ? null : (s.bg ?? null),
    id: /^i\w+$/.test(s.id) ? s.id : uid(),
    andr: s.andr || new Date().toISOString(),
    projekt: { ...b.projekt, ...s.projekt },
    objs: s.objs.map(o => ({ ...O(), ...o })),
  };
};
const lasIn = async t => {
  let s;
  try {
    s = JSON.parse(t.replace(/^\uFEFF/, '').trim());
  } catch {
    toast('Det gick inte att läsa filen. Kontrollera att hela filen är med.');
    return;
  }
  if (s?.objfil) return objIn(s);
  if (s?.alla && Array.isArray(s.lista) && s.lista.every(giltig)) {
    let n = 0;
    for (const x of s.lista.map(nor)) {
      const m = M.find(y => y.id === x.id);
      if (m && m.andr >= x.andr) continue;
      await DB.put(x);
      n++;
    }
    render();
    toast(
      `${n} projekt är inlästa.${s.lista.length - n ? ` ${s.lista.length - n} fanns redan i samma eller nyare version.` : ''}`,
    );
    return;
  }
  if (!giltig(s)) {
    toast('Filen är inte en projektfil från den här appen.');
    return;
  }
  const d = s.andr,
    x = nor(s),
    m = M.find(y => y.id === x.id) || (!s.id && ptit(x) !== 'Nytt projekt' && M.find(y => ptit(y) === ptit(x)));
  if (m) {
    inn = { s: x, m, d };
    render();
    scrollTo(0, 0);
  } else {
    await DB.put(x);
    await oppna(x.id);
    toast(`${ptit(x)} är öppnat, ${x.objs.length} objekt.`);
  }
};
const ui0 = () => {
  vald.clear();
  agO = vant = forh = pm = mi = null;
  avAlla = false;
  avSort = 'nr';
  fy.d = '';
  fy.o = false;
  sel = po = mode = inn = hist = null;
  phase = 0;
  pts = [];
  pjOpen = false;
  zoom = innerWidth < 600 ? 1.8 : 1;
  $('#toast').hidden = true;
  if ($('#ed').open) $('#ed').close();
};
const adress = x => {
  try {
    history.pushState(null, '', '#' + x);
  } catch {}
};
const oppna = async (id, oid, bak) => {
  await flush();
  const s = await DB.get(id, true);
  if (!s) {
    await A.hem();
    toast('Projektet finns inte kvar.');
    return;
  }
  S = nor(s);
  await autoLas(id);
  await parkLas(id);
  ui0();
  tab = 'karta';
  if (get(oid)) sel = oid;
  if (!bak) adress(id);
  render();
  scrollTo(0, 0);
  $('.sheet')?.scrollTo(0, 0);
};
const hem = async bak => {
  if (mode === 'sch' || mode === 'ber') {
    S.work[mode] = S.work[mode].filter(l => l.length > 1);
    save();
  }
  if (at) await autoSkriv();
  await flush();
  const s = S;
  M = await DB.all();
  S = blank();
  auto = null;
  ui0();
  tab = 'hem';
  if (!bak) adress('');
  render();
  scrollTo(0, 0);
  if (s.id && !s.ark && !mem && osaker(s) && M.some(m => m.id === s.id))
    toast(`${ptit(s)} är inte sparat i någon fil.`, () => sparaFil(s), 'Spara projektfil');
};
const flytta = async (id, ark) => {
  await flush();
  const s = nor(await DB.get(id, true)),
    f = s.ark || null;
  s.ark = ark ? today() : null;
  s.andr = new Date().toISOString();
  await DB.put(s);
  await hem(tab === 'hem');
  toast(`${ptit(s)} är flyttat till ${ark ? 'arkivet' : 'aktiva projekt'}.`, async () => {
    s.ark = f;
    await DB.put(s);
    if (tab === 'hem') render();
  });
};
// hämtar byggnadens uppgifter, inte nummer, placering eller åtgärder, som hör till det nya projektet
const kalla = async v => {
  const [pid, oid] = v.split(':'),
    mal = S,
    id = sel,
    p = await DB.get(pid),
    o = p?.objs.find(x => x.id === oid);
  if (!o || S !== mal || !get(id)) {
    toast('Objektet kunde inte hämtas.');
    return null;
  }
  return { p: nor(p), o: { ...O(), ...o }, mal: get(id) };
};
const hamtaU = async v => {
  const k = await kalla(v);
  if (!k) return;
  keep();
  const { p, o, mal } = k;
  for (const f of ['fast', 'adr']) if (o[f]) mal[f] = o[f];
  for (const f of ['typ', 'und', 'sak', 'stom', 'bjk', 'fas', 'grl', 'grk', 'sko', 'kan', 'satt']) mal[f] = o[f];
  const foto = !mal.foto && !!o.foto;
  if (foto) Object.assign(mal, { foto: o.foto, fkb: null });
  mal.fran = { titel: ptit(p), nr: o.nr, foto };
  save();
  render();
  toast('Uppgifterna är hämtade. Kontrollera att de fortfarande stämmer.', true);
};
const hamtaB = async v => {
  const k = await kalla(v);
  if (!k) return;
  const { p, o, mal } = k,
    g = p.prot[o.id],
    n = S.prot[mal.id];
  if (n && n.fas.length + n.rooms.length) {
    toast('Objektet har redan fasader eller rum. Ta bort dem först om du vill hämta de gamla.');
    return;
  }
  keep();
  const i = tfSist(g.info),
    dat = i === undefined ? '' : g.info[i].datum,
    sv = l => structuredClone(l || []).map(m => ({ ...m, p: 0 }));
  const dm = new Map((g.delar || []).map(x => [x.id, uid()]));
  S.prot[mal.id] = {
    ...n,
    delar: (g.delar || []).map(x => ({ ...x, id: dm.get(x.id), datum: '', sign: '' })),
    fas: g.fas.map(f => ({
      ...f,
      id: uid(),
      marks: sv(f.marks),
      gam: f.gam || g.info?.[0]?.datum || dat || 'datum saknas',
    })),
    rooms: g.rooms.map(q => ({
      ...q,
      id: uid(),
      ...(q.del ? { del: dm.get(q.del) } : {}),
      c: Object.fromEntries(Object.entries(q.c).map(([a, b]) => [a, sv(b)])),
    })),
    fran: { titel: ptit(p), nr: o.nr, datum: dat, k: i ?? 0 },
    koll: false,
  };
  save();
  po = mal.id;
  phase = 0;
  tab = 'besikt';
  render();
  scrollTo(0, 0);
  toast('Den tidigare besiktningen är hämtad.', true);
};
