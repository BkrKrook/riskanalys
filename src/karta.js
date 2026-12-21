/* karta: S.bg.m är meter per kartenhet, kartan är alltid 1000 enheter bred.
   Ritytan är större än bilden: MAR kartenheter på varje sida, så att man kan zooma ut och rita utanför bilden */
const MAR = 300,
  ZMIN = 1000 / (1000 + 2 * MAR);
const mpu = () => S.bg?.m,
  bgSrc = () => S.bg.src,
  work = () => S.work,
  rad = () => S.rad;
const ZC = {
  b: ['#14c4ec', 'sch', 'Besiktning schakt'],
  s: ['#4a62ff', 'sch', 'Inventering schakt'],
  p: ['#ff2a33', 'ber', 'Inventering sprängning'],
};
const OMF = ['inget bergarbete', 'liten', 'medel', 'stor'],
  JORD = ['berg', 'morän', 'lösa jordar'],
  MINST = 3;
const risk = () => (S.risk ??= { omf: '', und: '', mot: '', ok: null }),
  logg = () => S.logg;
const alla = () => {
  const ut = new Map(),
    ny = (l, m) => {
      for (const x of l) {
        const e = x.id === 'detta';
        if (e && !m) continue;
        if (!e && M.some(q => ptit(q) === x.namn && q.logg.some(y => y.id === 'detta'))) continue;
        ut.set(e ? m.id : x.id, e ? { ...x, id: m.id, namn: ptit(m) } : x);
      }
    };
  ny(logg());
  for (const m of M) if (m.id !== S.id) ny(m.logg, m);
  return [...ut.values()];
};
const sug = () => {
  const k = risk(),
    l = alla().filter(x => x.omf === k.omf && x.und === k.und),
    o = { n: l.length, upp: l.filter(x => x.upp).length };
  if (l.length < MINST) return o;
  o.r = {};
  o.sp = {};
  for (const z in START) {
    const v = l.map(x => +x.eft[z] || x.r[z]).sort((a, b) => a - b),
      m = v.length >> 1,
      med = v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
    o.r[z] = Math.max(START[z], Math.ceil(med / 5) * 5);
    o.sp[z] = v[0] === v.at(-1) ? v[0] + ' m' : v[0] + '–' + v.at(-1) + ' m';
  }
  return o;
};
const rst = () => {
  const k = risk().ok;
  return k
    ? `Fastställda av ${esc(k.sign)} ${k.date}.`
    : '<span class="red">Inte fastställda. Konsulten bestämmer avstånden.</span>';
};
const vRisk = () => {
  const k = risk(),
    g = sug(),
    me = logg().find(x => x.id === 'detta'),
    se = (q, t, l) =>
      `<label class="fld">${t}<select id="q-${q}" data-q="${q}">${k[q] ? '' : '<option value="">Välj</option>'}${l.map(v => `<option${v === k[q] ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;
  return `<section class="box"><h3>Riskavstånd</h3><p id="rst" style="margin:4px 0 10px">${rst()}</p><div class="g2">${se('omf', 'Bergarbetets omfattning', OMF)}${se('und', 'Undergrund i området', JORD)}</div><label class="fld" style="margin-top:10px">Motivering<input id="q-mot" data-q="mot" maxlength="160" value="${esc(k.mot)}" autocomplete="off"></label>
 ${
   g.r
     ? `<p style="margin-top:12px"><b>Förslag från ${g.n} liknande uppdrag, varav ${g.upp} uppföljda</b></p>${Object.entries(
         ZC,
       )
         .map(([z, [, , t]]) => `<div>${t}: ${g.r[z]} m <span class="mut">(tidigare ${g.sp[z]})</span></div>`)
         .join('')}`
     : `<p class="mut" style="margin-top:12px">Inget förslag än. Det kommer när minst ${MINST} liknande uppdrag har fastställda avstånd${k.omf && k.und ? `, nu finns ${g.n}` : ''}.</p>`
 }
 <div class="row" style="margin-top:12px"><button class="pri" data-a="faststall">Fastställ avstånden</button>${g.r ? '<button data-a="forslag">Använd förslaget</button>' : ''}</div>
 ${
   me
     ? `<h3 style="margin-top:16px">Uppföljning efter arbetet</h3><p class="mut">Skriv avståndet som hade behövts om det skiljer sig från det du valde. Det används i förslag till nästa uppdrag.</p><div class="inf">${Object.entries(
         ZC,
       )
         .map(
           ([z, [, , t]]) =>
             `<label class="fld">${t} (m)<input type="number" min="1" max="500" id="e-${z}" data-e="${z}" value="${me.eft[z] || ''}" placeholder="${me.r[z]}"></label>`,
         )
         .join(
           '',
         )}</div><label class="chk"><input type="checkbox" id="e-upp" data-e="upp"${me.upp ? ' checked' : ''}>Uppdraget är uppföljt</label>`
     : ''
 }
 <details><summary>Så räknas förslaget</summary><p class="mut">Mittvärdet av avstånden i uppdrag med samma omfattning och undergrund, avrundat uppåt till närmaste 5 m. Uppföljda avstånd går före valda. Förslaget går aldrig under 30 m för besiktning schakt, 50 m för inventering schakt och 100 m för sprängning.</p>${(me ? 1 : 0) + alla().length ? `<div class="scroll"><table><thead><tr><th>Uppdrag</th><th>Omfattning</th><th>Undergrund</th><th class="r">Sprängning</th><th class="r">Efter uppföljning</th></tr></thead><tbody>${[...(me ? [me] : []), ...alla()].map(x => `<tr><td>${esc(x.id === 'detta' ? title() : x.namn)}</td><td>${x.omf}</td><td>${x.und}</td><td class="r num">${x.r.p} m</td><td class="r num">${x.upp ? (x.eft.p || x.r.p) + ' m' : '-'}</td></tr>`).join('')}</tbody></table></div>` : ''}</details></section>`;
};
const inside = (x, y, l) => {
  let c = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
    const [a, b] = l[i],
      [d, e] = l[j];
    if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c;
  }
  return c;
};
const dist = (o, t) => {
  const m = mpu(),
    ls = work()[t].filter(l => l.length > 1);
  if (!m || !ls.length) return null;
  return Math.round(
    m *
      Math.min(
        ...ls.map(l => {
          const poly = t === 'ber' && l.length > 2;
          return poly && inside(o.x, o.y, l) ? 0 : near({ t: 'l', pts: poly ? [...l, l[0]] : l }, [o.x, o.y]);
        }),
      ),
  );
};
const distTxt = o => {
  const a = dist(o, 'sch'),
    b = dist(o, 'ber');
  return [a !== null && `${a} m till schakt`, b !== null && `${b} m till bergschakt`].filter(Boolean).join(' och ');
};
const shp = (l, t, a) =>
  `<${t === 'ber' && l.length > 2 ? 'polygon' : 'polyline'} points="${l.join(' ')}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const zone = (z, k, H) => {
  const [c, t] = ZC[z],
    R = (2 * rad()[z]) / mpu(),
    ls = work()[t].filter(l => l.length > 1),
    s = (col, w) =>
      ls
        .map(l => shp(l, t, `stroke="${col}" stroke-width="${w}" fill="${t === 'ber' && l.length > 2 ? col : 'none'}"`))
        .join('');
  return ls.length
    ? `<mask id="z${z}" maskUnits="userSpaceOnUse" x="${-MAR}" y="${-MAR}" width="${1000 + 2 * MAR}" height="${H + 2 * MAR}">${s('#fff', R + 3 * k)}${s('#161616', Math.max(0, R - 3 * k))}</mask><rect x="${-MAR}" y="${-MAR}" width="${1000 + 2 * MAR}" height="${H + 2 * MAR}" fill="${c}" mask="url(#z${z})"/>`
    : '';
};
const overlay = (k, H) => {
  const W = work();
  return (
    (mpu()
      ? ['s', 'b', 'p']
          .filter(z => zones[z])
          .map(z => zone(z, k, H))
          .join('')
      : '') +
    W.ber
      .map(l =>
        shp(
          l,
          'ber',
          `stroke="#d4141c" stroke-width="${(l.length > 2 ? 3 : 14) * k}" fill="${l.length > 2 ? '#d4141c' : 'none'}" fill-opacity=".55"`,
        ),
      )
      .join('') +
    W.sch
      .map(
        l =>
          shp(l, 'sch', `stroke="#36223d" stroke-width="${8 * k}" fill="none"`) +
          shp(l, 'sch', `stroke="#fff" stroke-width="${2 * k}" stroke-dasharray="${8 * k} ${7 * k}" fill="none"`),
      )
      .join('') +
    (mode === 'sch' || mode === 'ber' ? W[mode].at(-1) : mode === 'skala' ? pts : [])
      .map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${6 * k}" fill="#fff" stroke="#14637b" stroke-width="${3 * k}"/>`)
      .join('') +
    (mode === 'skala' && pts.length === 2
      ? `<path d="M${pts[0]}L${pts[1]}" stroke="#14637b" stroke-width="${3 * k}"/>`
      : '')
  );
};
/* mätpunkten: ovanför numret, eller där användaren har flyttat den (o.mp) */
const MP =
  '<g transform="translate(0 -26)" stroke="#d4141c" stroke-width="2.5"><circle r="8" fill="#fff"/><path d="M-5-5 5 5M5-5-5 5"/></g>';
const drawMap = () => {
  const w = $('.map');
  if (!w || !S.bg) return;
  const fit = zoom <= ZMIN + 1e-9;
  w.classList.toggle('fit', fit);
  const H = S.bg.h,
    p = (w.clientWidth * zoom) / 1000,
    k = 1 / p,
    VW = 1000 + 2 * MAR,
    VH = H + 2 * MAR;
  w.innerHTML = `<svg viewBox="${-MAR} ${-MAR} ${VW} ${VH}" width="${Math.round(VW * p)}" height="${Math.round(VH * p)}" role="group" aria-label="Karta med numrerade objekt"><rect x="${-MAR}" y="${-MAR}" width="${VW}" height="${VH}" fill="#e4e0e6"/><image href="${bgSrc()}" width="1000" height="${H}"/><rect width="1000" height="${H}" fill="none" stroke="#85768c" stroke-width="${k}"/>${overlay(k, H)}${sorted()
    .map(o => {
      const bw = Math.max(30, o.nr.length * 9 + 14);
      return `<g class="mk" tabindex="0" role="button" aria-label="Objekt ${esc(o.nr)}, ${esc(o.adr)}" data-id="${o.id}" transform="translate(${o.x} ${o.y}) scale(${k})"><rect x="${-bw / 2 - 5}" y="-20" width="${bw + 10}" height="40" fill="transparent"/><rect class="bx" x="${-bw / 2}" y="-14" width="${bw}" height="28" rx="5" fill="${o.id === sel ? '#14637b' : '#36223d'}" stroke="#fff" stroke-width="2"/><text y="5.5" text-anchor="middle" fill="#fff" font-size="15" font-weight="800">${esc(o.nr)}</text>${o.mat !== 'utförs ej' && !o.mp ? MP : ''}</g>`;
    })
    .join('')}${sorted()
    .filter(o => o.mat !== 'utförs ej' && o.mp)
    .map(
      o =>
        `<g class="mp" transform="translate(${o.mp.x} ${o.mp.y}) scale(${k}) translate(0 26)" aria-hidden="true">${MP}</g>`,
    )
    .join('')}</svg>`;
  w.style.height = '';
  if (!fit) w.style.height = Math.round(H * p + w.offsetHeight - w.clientHeight) + 'px';
};
const zoomTill = z => {
  const w = $('.map');
  if (!w) return;
  const f = [(w.scrollLeft + w.clientWidth / 2) / w.scrollWidth, (w.scrollTop + w.clientHeight / 2) / w.scrollHeight];
  zoom = z;
  drawMap();
  w.scrollLeft = f[0] * w.scrollWidth - w.clientWidth / 2;
  w.scrollTop = f[1] * w.scrollHeight - w.clientHeight / 2;
};
const pick = id => {
  sel = id;
  mode = null;
  render();
  $('.sheet')?.scrollTo(0, 0);
};
const mapClick = e => {
  const s = e.currentTarget.querySelector('svg'),
    r = s.getBoundingClientRect(),
    u = (1000 + 2 * MAR) / r.width,
    x = Math.round((e.clientX - r.left) * u - MAR),
    y = Math.round((e.clientY - r.top) * u - MAR);
  if (mode === 'ny') {
    keep();
    const o = O(uid(), nextNr(), '', '', x, y);
    S.objs.push(o);
    save();
    pick(o.id);
    toast(`Objekt ${o.nr} är tillagt. Ändra numret om du vill.`, true);
    return;
  }
  if (mode === 'sch' || mode === 'ber') {
    S.work[mode].at(-1).push([x, y]);
    save();
    drawMap();
    return;
  }
  if (mode === 'skala') {
    if (pts.length === 2) pts = [];
    pts.push([x, y]);
    render();
    if (pts.length === 2) $('#meter').focus();
    return;
  }
  if (mode === 'matp') {
    keep();
    get(sel).mp = { x, y };
    mode = null;
    save();
    render();
    toast('Mätpunkten är flyttad.', true);
    return;
  }
  if (mode === 'flytta') {
    keep();
    const o = get(sel);
    if (o.mp) o.mp = { x: o.mp.x + x - o.x, y: o.mp.y + y - o.y };
    Object.assign(o, { x, y });
    mode = null;
    save();
    render();
    toast('Objektet är flyttat.', true);
    return;
  }
  const g = e.target.closest('.mk');
  if (g) pick(g.dataset.id);
};
