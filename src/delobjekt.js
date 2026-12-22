/* flera besiktningsmän: delobjekt (till exempel Lgh 1001, Allmänna utrymmen) och ändringstider per del (ch) och borttagna delar (bort), så att objektfiler kan slås ihop */
const tick = (u, p = prot()) => {
    (p.ch ??= {})[u] = new Date().toISOString();
  },
  bortT = (u, p = prot()) => {
    (p.bort ??= {})[u] = new Date().toISOString();
  },
  delar = (p = prot()) => p.delar || [];
const rumGr = p => {
  const d = p.delar || [],
    ids = new Set(d.map(x => x.id)),
    ov = p.rooms.filter(r => !ids.has(r.del));
  return [
    ...(ov.length || !d.length ? [{ del: null, rum: ov }] : []),
    ...d.map(x => ({ del: x, rum: p.rooms.filter(r => r.del === x.id) })),
  ];
};
const delT = x =>
  [x.namn.trim() || 'Delobjekt', x.datum && 'besiktat ' + x.datum, x.sign && 'signatur ' + x.sign]
    .filter(Boolean)
    .join(' · ');
/* radens höjd i mm och textstorlek: 22 mm, eller så hög som namnet eller anmärkningen kräver. Räcker inte en hel sida krymper texten */
let matt = null;
const rumNamn = r => r.namn.trim() || rumB(r.bet) || r.bet || '';
const rumRad = r => {
  matt ??= nyPdf();
  for (let s = 9; ; s -= 0.5) {
    matt.setFontSize(s);
    const h =
      7.3 +
      (Math.max(
        ...[
          [rumNamn(r), 18],
          [r.anm, 28],
        ].map(([t, w]) => matt.splitTextToSize(String(t || ''), w).length),
      ) -
        1) *
        s *
        RADH;
    if (h <= 190 || s <= 4) return { h: Math.max(22, h), s };
  }
};
const rumSidor = p => {
  const lim = 234 - bilH(),
    it = [];
  for (const g of rumGr(p)) {
    if (p.delar?.length) it.push({ t: 'h', h: 8, txt: g.del ? delT(g.del) : 'Rum utanför delobjekt' });
    if (g.del && !g.rum.length) it.push({ t: '0', h: 8, txt: 'Inga rum.' });
    for (const r of g.rum) it.push({ t: 'r', r, ...rumRad(r) });
  }
  const s = [];
  let cur = null,
    y = 0;
  it.forEach((x, i) => {
    const nx = it[i + 1],
      need = x.h + (x.t === 'h' && nx ? nx.h : 0);
    if (!cur || y + need > lim) {
      cur = [];
      s.push(cur);
      y = 0;
    }
    cur.push(x);
    y += x.h;
  });
  return s;
};
const rumTab = l =>
  l.length
    ? `<div class="scroll"><table class="rooms"><thead><tr><th>Rum</th>${SIDES.map(s => `<th>${s[1]}</th>`).join('')}<th>Anmärkning</th></tr></thead><tbody>${l.map(r => `<tr><td>${rbSel(r)}<input id="rn-${r.id}" data-rn="${r.id}" value="${esc(r.namn)}" aria-label="Rummets namn" style="margin-top:4px;width:100%"><button data-dr="${r.id}" style="width:100%;margin-top:4px;min-height:36px;padding:4px">Ta bort</button></td>${SIDES.map(([k, t]) => `<td><button class="cell" data-c="${r.id}:${k}" aria-label="${esc(r.namn)}, ${t}"><svg viewBox="0 0 1000 ${CH}">${(r.c[k] || []).map(m => mark(m, 1)).join('')}</svg></button></td>`).join('')}<td><textarea id="ra-${r.id}" data-ra="${r.id}" aria-label="Anmärkning">${esc(r.anm)}</textarea></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="mut">Inga rum än.</p>';
const rumUI = p =>
  rumGr(p)
    .map(g =>
      g.del
        ? `<div class="box" id="del-${g.del.id}"><div class="row" style="align-items:end"><label class="fld" style="flex:1 1 180px">Delobjekt<input id="dl-${g.del.id}" data-dl="${g.del.id}:namn" value="${esc(g.del.namn)}" autocomplete="off"></label><label class="fld" style="flex:0 1 170px">Datum<input type="date" data-dl="${g.del.id}:datum" value="${esc(g.del.datum || '')}"></label><label class="fld" style="flex:0 1 110px">Signatur<input data-dl="${g.del.id}:sign" value="${esc(g.del.sign || '')}" maxlength="6" autocomplete="off" autocapitalize="characters"></label></div><div style="margin-top:10px">${rumTab(g.rum)}</div><div class="row" style="margin-top:10px"><button data-rd="${g.del.id}">Lägg till rum i ${esc(g.del.namn || 'delobjektet')}</button><button data-dd="${g.del.id}">Ta bort delobjektet</button></div></div>`
        : (p.delar?.length ? '<h3 style="margin:16px 0 8px">Rum utanför delobjekt</h3>' : '') + rumTab(g.rum),
    )
    .join('');
const flerBox = () =>
  `<div class="box" style="margin-top:24px"><h3>Flera besiktningsmän</h3><ol style="margin:6px 0 12px;padding-left:22px"><li>Var och en besiktar sina delobjekt i sin egen kopia av projektet.</li><li>När objektet är klart väljer var och en Spara objektfil och skickar filen till den som skickar protokollet, till exempel med AirDrop.</li><li>Mottagaren väljer Slå ihop objektfil och sedan filen.</li></ol><div class="row"><button data-a="ospara">Spara objektfil</button><label class="file">Slå ihop objektfil<input type="file" id="ofi" accept=".json,.txt,application/json,text/plain"></label></div></div>`;
const lik = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b || {}).sort());
/* sammanslagning: per fasad, rum och delobjekt vinner den senast ändrade versionen. Två personer arbetar aldrig i samma delobjekt, så krockar uppstår inte i praktiken */
const slaIhop = (L, R) => {
  const tid = (p, u) => p.ch?.[u] || '',
    ut = { ...L },
    n = { ny: [], ers: [], bort: [], inf: [] },
    namn = (k, x) =>
      k === 'fas'
        ? 'fasad'
        : k === 'delar'
          ? 'delobjekt ' + (x.namn || '')
          : 'rum ' + [x.bet, x.namn].filter(Boolean).join(' ');
  for (const k of ['delar', 'fas', 'rooms']) {
    const a = L[k] || [],
      b = R[k] || [],
      out = [];
    for (const x of a) {
      const y = b.find(z => z.id === x.id),
        ta = tid(L, x.id),
        db = R.bort?.[x.id];
      if (y) {
        if (tid(R, x.id) > ta && JSON.stringify(x) !== JSON.stringify(y)) {
          out.push(y);
          n.ers.push(namn(k, y));
        } else out.push(x);
      } else if (db && db > ta) n.bort.push(namn(k, x));
      else out.push(x);
    }
    for (const y of b) {
      if (a.some(x => x.id === y.id)) continue;
      const da = L.bort?.[y.id];
      if (da && da >= tid(R, y.id)) continue;
      out.push(y);
      n.ny.push(namn(k, y));
    }
    if (out.length || L[k]) ut[k] = out;
  }
  ut.info = { ...L.info };
  for (const k of [...new Set([...Object.keys(L.info || {}), ...Object.keys(R.info || {})])].map(Number)) {
    const a = L.info?.[k] || {},
      b = R.info?.[k] || {},
      [g, y] = tid(R, 'i' + k) > tid(L, 'i' + k) ? [a, b] : [b, a],
      v = {};
    for (const [f, x] of [...Object.entries(g), ...Object.entries(y)]) if (x !== '' && x != null) v[f] = x;
    if (Object.keys(v).length && !lik(v, a)) {
      ut.info[k] = v;
      n.inf.push(tfBest(k));
    }
  }
  for (const k of ['ch', 'bort']) {
    const m = { ...L[k] };
    for (const [u, t] of Object.entries(R[k] || {})) if (!(m[u] >= t)) m[u] = t;
    if (Object.keys(m).length) ut[k] = m;
  }
  if (R.koll) ut.koll = true;
  if (!ut.fran && R.fran) ut.fran = R.fran;
  return { ut, n };
};
let mi = null;
const AGN = {
  fn: 'förnamn',
  en: 'efternamn',
  gata: 'gatuadress',
  pnr: 'postnummer',
  ort: 'ort',
  tel: 'telefon',
  epost: 'e-post',
  kon: 'kontaktperson',
};
const objOk = s =>
  s.v === 2 &&
  typeof s.pid === 'string' &&
  typeof s.oid === 'string' &&
  !!s.prot &&
  Array.isArray(s.prot.fas) &&
  Array.isArray(s.prot.rooms) &&
  s.prot.fas.every(f => /^data:image\/(jpeg|png);base64,/.test(f?.src || '')) &&
  s.prot.rooms.every(r => r?.id && r.c && typeof r.c === 'object') &&
  okej(s);
const objIn = async s => {
  if (!objOk(s)) {
    toast('Filen är inte en objektfil från den här appen.');
    return;
  }
  const m = M.find(x => x.id === s.pid);
  if (!m) {
    toast(`Projektet ${ptit(s.projekt || {})} finns inte här. Öppna projektfilen först.`);
    return;
  }
  if (m.ark) {
    toast('Projektet är arkiverat. Flytta det till aktiva först.');
    return;
  }
  if (S.id !== m.id) await oppna(m.id);
  const o = get(s.oid);
  if (!o) {
    toast(`Objekt ${s.obj?.nr || ''} finns inte i projektet.`);
    return;
  }
  mi = { s, oid: o.id };
  po = o.id;
  tab = 'besikt';
  render();
  scrollTo(0, 0);
};
const miData = () => {
  const o = get(mi.oid),
    { ut, n } = slaIhop(S.prot[o.id] || { fas: [], rooms: [] }, mi.s.prot),
    ag = Object.entries(mi.s.ag || {}).filter(
      ([k, v]) =>
        AGN[k] &&
        (k === 'kon' ? v && !agv(o).kon : typeof v === 'string' && v.trim() && !String(agv(o)[k] || '').trim()),
    ),
    rb = (mi.s.rumsb || []).filter(e => e?.s && e.b && !RUM.some(x => x[0] === e.s) && !rumsb().some(x => x.s === e.s));
  return { o, ut, n, ag, rb };
};
const miBox = () => {
  if (!mi || mi.oid !== po) return '';
  const { o, n, ag, rb } = miData(),
    l = [
      n.ny.length && 'Läggs till: ' + n.ny.join(', ') + '.',
      n.ers.length && 'Ersätts med filens nyare version: ' + n.ers.join(', ') + '.',
      n.bort.length && 'Tas bort, eftersom de är borttagna i filen: ' + n.bort.join(', ') + '.',
      n.inf.length && 'Uppgifterna uppdateras för ' + n.inf.join(', ') + '.',
      ag.length && 'Ägarens ' + ag.map(x => AGN[x[0]]).join(', ') + ' fylls i.',
      rb.length && 'Egna rumsbeteckningar läggs till: ' + rb.map(e => e.s + ' ' + e.b).join(', ') + '.',
    ].filter(Boolean);
  return `<div class="box" id="mi" style="margin:0 0 16px"><h3>Objektfil för objekt ${esc(o.nr)}${/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(mi.s.tid || '') ? ', sparad ' + esc(dag(mi.s.tid)) + ' kl. ' + esc(kl(mi.s.tid)) : ''}</h3>${l.length ? `<ul style="margin:6px 0 12px;padding-left:22px">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="row"><button class="pri" data-a="mija">Slå ihop</button><button data-a="minej">Avbryt</button></div>` : '<p style="margin:6px 0 12px">Filen innehåller inget nytt för objektet.</p><button data-a="minej">Stäng</button>'}</div>`;
};
