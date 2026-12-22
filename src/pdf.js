/* PDF */
const PL = [54, 34, 61],
  BL = [15, 15, 15],
  GR = [95, 85, 100];
let busy = false;
const RADH = (1.15 * 25.4) / 72; // radavstånd i mm per punkt textstorlek, samma som jsPDF
const rgb = c => c.match(/\w\w/g).map(v => parseInt(v, 16));
/* PDF-typsnittet har bara västeuropeiska bokstäver. Andra byts mot närmaste: č blir c, đ blir d. Utan det försvinner de ur namnen */
const LAT = {
  đ: 'd',
  Đ: 'D',
  ł: 'l',
  Ł: 'L',
  ħ: 'h',
  Ħ: 'H',
  ı: 'i',
  ŧ: 't',
  Ŧ: 'T',
  '−': '-',
  '→': '->',
  '≤': '<=',
  '≥': '>=',
};
const latin = s =>
  String(s)
    .normalize('NFC')
    .replace(
      /[^\x00-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/gu,
      c => LAT[c] ?? (/[\p{M}\p{Cf}]/u.test(c) ? '' : c.normalize('NFKD').replace(/[^\x00-\xff]/g, '') || '?'),
    );
const nyPdf = () => {
  const d = new jspdf.jsPDF({ compress: true });
  for (const f of ['text', 'splitTextToSize', 'getTextWidth']) {
    const g = d[f];
    d[f] = (t, ...r) => g.call(d, Array.isArray(t) ? t.map(latin) : latin(t), ...r);
  }
  return d;
};
const raster = async (src, w, h) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, w, h);
  x.drawImage(i, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.9);
};
const logo = () =>
  raster(
    getComputedStyle(document.documentElement)
      .getPropertyValue('--lg')
      .trim()
      .replace(/^url\(["']?|["']?\)$/g, ''),
    960,
    131,
  );
const txt = (d, s, x, y, o = {}) => {
  d.setFont('helvetica', o.b ? 'bold' : 'normal');
  d.setFontSize(o.s || 10);
  d.setTextColor(...(o.c || BL));
  const l = d.splitTextToSize(String(s ?? ''), o.w || 180);
  d.text(l, x, y, { align: o.a || 'left' });
  return l.length;
};
const band = (d, y, h, cols) => {
  d.setFillColor(...PL);
  d.rect(16, y, 178, h, 'F');
  let x = 16;
  for (const [w, t, v] of cols) {
    txt(d, t, x + 2.5, y + 5, { s: 8, c: [228, 217, 232] });
    txt(d, v, x + 2.5, y + 11, { s: 10.5, c: [255, 255, 255], w: w - 4 });
    x += w;
  }
};
const marksPdf = (d, list, x, y, k, cell) => {
  d.setLineCap('round');
  d.setLineJoin('round');
  for (const m of list) {
    const c = rgb(tfFarg(m.p));
    if (m.t === 'l') {
      d.setDrawColor(...c);
      d.setLineWidth((cell ? 18 : 5) * k);
      d.lines(
        m.pts.slice(1).map((p, i) => [(p[0] - m.pts[i][0]) * k, (p[1] - m.pts[i][1]) * k]),
        x + m.pts[0][0] * k,
        y + m.pts[0][1] * k,
      );
    } else if (m.t === 's') {
      d.setDrawColor(...c);
      d.setLineWidth((cell ? 18 : 5) * k);
      if (dashed(m)) d.setLineDashPattern(cell ? [50 * k, 45 * k] : [16 * k, 13 * k], 0);
      for (const [a, b, u, v] of segm(m)) d.line(x + a * k, y + b * k, x + u * k, y + v * k);
      d.setLineDashPattern([], 0);
    } else {
      const z = (cell ? 210 : 38) * k,
        X = x + m.x * k,
        Y = y + m.y * k,
        o = { align: 'center', baseline: 'middle' };
      d.setFont('helvetica', 'bold');
      d.setFontSize(z * 2.835);
      d.setTextColor(...c);
      if (m.s.startsWith('X ')) {
        d.setDrawColor(...c);
        d.setFillColor(255, 255, 255);
        d.setLineWidth(z * 0.08);
        d.rect(X - z * 0.95, Y - z * 0.55, z * 1.1, z * 1.1, 'FD');
        d.text('X', X - z * 0.4, Y, o);
        d.text(m.s[2], X + z * 0.65, Y, o);
      } else d.text(m.s, X, Y, o);
    }
  }
};
const foot = d => {
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    d.setPage(i);
    txt(d, 'Videntes vibrations- och omgivningskontroll AB', 16, 287, { s: 8, c: GR });
    txt(d, i + ' av ' + n, 194, 287, { s: 8, c: GR, a: 'right' });
  }
};
const fname = (...a) =>
  a
    .filter(Boolean)
    .join('_')
    .replace(/[\\/:*?"<>|]/g, '-');
const ymd = s => (s || today()).replace(/-/g, '').slice(2);
const line = (d, c = [205, 196, 209]) => {
  d.setDrawColor(...c);
  d.setLineWidth(0.2);
};
const jpegB = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.88));
const mapCanvas = async () => {
  if (!S.bg) return null;
  const i = new Image();
  i.src = bgSrc();
  await i.decode();
  const k = 1.8,
    wk = work(),
    zr = t =>
      mpu()
        ? Math.max(0, ...['s', 'b', 'p'].filter(z => zones[z] && ZC[z][1] === t).map(z => rad()[z] / mpu() + 3))
        : 0,
    // [x, y, marginal] för det som ligger utanför bilden: arbeten med sin största zon, objekt med sin etikett. Allt inom bilden ger samma kartbild som förut
    ut = ([x, y]) => x < 0 || y < 0 || x > 1000 || y > S.bg.h,
    ps = [
      ...['sch', 'ber'].flatMap(t =>
        wk[t]
          .filter(l => l.length > 1 && l.some(ut))
          .flat()
          .map(q => [...q, Math.max(10, zr(t))]),
      ),
      ...S.objs.filter(o => ut([o.x, o.y])).map(o => [o.x, o.y, 50]),
    ],
    kl = (v, a) => Math.min(a + MAR, Math.max(-MAR, v)),
    x0 = kl(Math.min(0, ...ps.map(q => q[0] - q[2])), 1000),
    y0 = kl(Math.min(0, ...ps.map(q => q[1] - q[2])), S.bg.h),
    x1 = kl(Math.max(1000, ...ps.map(q => q[0] + q[2])), 1000),
    y1 = kl(Math.max(S.bg.h, ...ps.map(q => q[1] + q[2])), S.bg.h),
    W = Math.round((x1 - x0) * k),
    H = Math.round((y1 - y0) * k),
    ox = x0 * k,
    oy = y0 * k,
    cv = () => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const x = c.getContext('2d');
      x.lineJoin = x.lineCap = 'round';
      return [c, x];
    },
    [c, x] = cv(),
    pa = (q, l, t) => {
      q.beginPath();
      l.forEach((p, j) => q[j ? 'lineTo' : 'moveTo'](p[0] * k - ox, p[1] * k - oy));
      if (t === 'ber' && l.length > 2) {
        q.closePath();
        q.fill();
      }
      q.stroke();
    };
  x.fillStyle = '#e4e0e6';
  x.fillRect(0, 0, W, H);
  x.drawImage(i, -ox, -oy, 1000 * k, S.bg.h * k);
  if (mpu())
    for (const z of ['s', 'b', 'p']) {
      const [col, t] = ZC[z],
        ls = wk[t].filter(l => l.length > 1);
      if (!zones[z] || !ls.length) continue;
      const R = ((2 * rad()[z]) / mpu()) * k,
        [a, p] = cv(),
        [b, q] = cv();
      p.strokeStyle = p.fillStyle = col;
      p.lineWidth = R + 6;
      q.lineWidth = Math.max(1, R - 6);
      for (const l of ls) {
        pa(p, l, t);
        pa(q, l, t);
      }
      p.globalCompositeOperation = 'destination-out';
      p.globalAlpha = 0.92;
      p.drawImage(b, 0, 0);
      x.drawImage(a, 0, 0);
    }
  for (const l of wk.ber) {
    x.strokeStyle = '#d4141c';
    x.fillStyle = 'rgba(212,20,28,.55)';
    x.lineWidth = l.length > 2 ? 5 : 26;
    pa(x, l, 'ber');
  }
  for (const l of wk.sch) {
    x.strokeStyle = '#36223d';
    x.lineWidth = 14;
    pa(x, l, 'sch');
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.setLineDash([14, 12]);
    pa(x, l, 'sch');
    x.setLineDash([]);
  }
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = 'bold 28px Arial,sans-serif';
  for (const o of sorted()) {
    const X = o.x * k - ox,
      Y = o.y * k - oy,
      w = Math.max(52, x.measureText(o.nr).width + 24);
    x.fillStyle = '#36223d';
    x.strokeStyle = '#fff';
    x.lineWidth = 4;
    x.beginPath();
    x.rect(X - w / 2, Y - 24, w, 48);
    x.fill();
    x.stroke();
    x.fillStyle = '#fff';
    x.fillText(o.nr, X, Y + 2);
    if (o.mat !== 'utförs ej') {
      const mx = o.mp ? o.mp.x * k - ox : X,
        my = o.mp ? o.mp.y * k - oy : Y - 46;
      x.fillStyle = '#fff';
      x.strokeStyle = '#d4141c';
      x.lineWidth = 5;
      x.beginPath();
      x.arc(mx, my, 16, 0, 7);
      x.fill();
      x.stroke();
      x.beginPath();
      x.moveTo(mx - 10, my - 10);
      x.lineTo(mx + 10, my + 10);
      x.moveTo(mx + 10, my - 10);
      x.lineTo(mx - 10, my + 10);
      x.stroke();
    }
  }
  return c;
};
const bilagaPdf = async () => {
  const d = nyPdf(),
    lg = await logo(),
    v = S.versions.at(-1),
    dr = !v || diff().length + radCh().length > 0,
    dat = dr ? today() : v.date;
  const head = () => {
    txt(
      d,
      'Bilaga 1\n' + (!v ? 'Utkast' : dr ? 'Utkast, ändrat efter version ' + v.n : 'Version ' + v.n) + '\n' + dat,
      16,
      16,
      { s: 9 },
    );
    txt(d, S.projekt.namn + '\nProjektnr: ' + S.projekt.nr + '\nUtfört av: ' + S.projekt.sign, 86, 16, { s: 9 });
    d.addImage(lg, 'JPEG', 154, 13, 40, 5.46, 'lg');
  };
  head();
  txt(d, 'Inventerade fastigheter och anläggningar', 16, 42, { s: 17 });
  txt(d, 'Rekommenderade åtgärder. Riktvärden i mm/s.', 16, 50, { s: 10, c: GR });
  const W = [14, 29, 40, 14, 14, 11, 20, 22, 14],
    th = y => {
      d.setFillColor(...PL);
      d.rect(16, y, 178, 8, 'F');
      let x = 16;
      TH.forEach((t, i) => {
        txt(d, t, i > 2 && i < 6 ? x + W[i] - 1.5 : x + 1.5, y + 5.3, {
          s: 7.5,
          b: 1,
          c: [255, 255, 255],
          a: i > 2 && i < 6 ? 'right' : 'left',
        });
        x += W[i];
      });
      return y + 8;
    };
  let y = th(56);
  for (const r of rows()) {
    d.setFont('helvetica', 'normal');
    d.setFontSize(8);
    const H = Math.max(...r.map((c, i) => d.splitTextToSize(String(c), W[i] - 3).length)) * 3.4 + 4;
    if (y + H > 274) {
      d.addPage();
      head();
      y = th(36);
    }
    let x = 16;
    r.forEach((c, i) => {
      line(d);
      d.rect(x, y, W[i], H);
      txt(d, c, i > 2 && i < 6 ? x + W[i] - 1.5 : x + 1.5, y + 4.9, {
        s: 8,
        w: W[i] - 3,
        a: i > 2 && i < 6 ? 'right' : 'left',
      });
      x += W[i];
    });
    y += H;
  }
  const mc = await mapCanvas();
  if (mc) {
    d.addPage();
    head();
    txt(d, 'Översikt inventeringsområde', 16, 42, { s: 17 });
    const H = Math.min(170, (178 * mc.height) / mc.width),
      w = (H * mc.width) / mc.height;
    d.addImage(mc.toDataURL('image/jpeg', 0.85), 'JPEG', 105 - w / 2, 49, w, H, 'karta');
    let yy = 49 + H + 9;
    const lg2 = (c, t) => {
      d.setDrawColor(...rgb(c));
      d.setLineWidth(0.9);
      d.line(16, yy - 1.2, 28, yy - 1.2);
      txt(d, t, 33, yy);
      yy += 7;
    };
    lg2('#36223d', 'Planerad schakt');
    lg2('#d4141c', 'Planerad bergschakt');
    if (mpu())
      for (const z in ZC)
        if (zones[z] && work()[ZC[z][1]].length) lg2(ZC[z][0], `${ZC[z][2]}, inom cirka ${rad()[z]} m`);
    txt(
      d,
      'Siffrorna är inventerade objekt. Röd ring med kryss är rekommenderad mätpunkt för vibrationer.',
      16,
      yy + 1,
      { s: 9, c: GR },
    );
    const K = risk();
    if (mpu())
      txt(
        d,
        K.ok
          ? `Riskavstånden är fastställda av ${K.ok.sign} ${K.ok.date}.${K.mot ? ' Motivering: ' + K.mot : ''}`
          : 'Utkast: riskavstånden är inte fastställda.',
        16,
        yy + 8,
        { s: 9, b: !K.ok, c: K.ok ? GR : [138, 47, 92], w: 178 },
      );
  }
  for (const o of sorted()) {
    d.addPage();
    head();
    band(d, 36, 17, [
      [40, 'Objektsnummer', o.nr],
      [64, 'Fastighetsbeteckning', o.fast],
      [74, 'Objektsadress', o.adr],
    ]);
    line(d);
    d.rect(16, 53, 178, 112);
    if (o.foto) {
      const s = o.foto,
        p = d.getImageProperties(s),
        k = Math.min(170 / p.width, 104 / p.height),
        w = p.width * k,
        h = p.height * k;
      d.addImage(s, 'JPEG', 105 - w / 2, 109 - h / 2, w, h, o.id, 'FAST');
    } else txt(d, 'Foto saknas', 105, 110, { s: 14, c: [138, 47, 92], a: 'center' });
    const c = calc(o);
    d.rect(16, 165, 89, 88);
    d.rect(105, 165, 89, 88);
    ['typ', 'und', 'stom', 'fas', 'grl', 'grk', 'sko', 'kan'].forEach((k, i) =>
      txt(
        d,
        N[k] + ': ' + (o[k] || 'saknas') + (k === 'und' && o.und ? ` (${o.sak || 'bedömd'})` : ''),
        19,
        173 + i * 8.6,
        { w: 84 },
      ),
    );
    if (o.satt) txt(d, 'Befintliga sättningsskador, faktor 0,8', 19, 173 + 8 * 8.6);
    if (o.kom?.trim()) {
      const l = d.splitTextToSize('Kommentar: ' + o.kom.trim().replace(/\s+/g, ' '), 178);
      txt(d, l.slice(0, 6).join('\n'), 16, 259, { s: 9, w: 178 });
    }
    [
      ['Besiktningsomfattning', besV(o) || 'saknas'],
      ['Provtryckning', o.prov],
      ['Vibrationsmätning', o.mat],
      ['Riktvärden för vibrationer', ''],
      ['Sprängning V10', rnd(c.v) + ' mm/s'],
      ['Schaktning, pålning, spontning Vmax', rnd(c.s) + ' mm/s'],
      ['Packning Vmax', rnd(c.p) + ' mm/s'],
    ].forEach(([a, b], i) => {
      const yy = 173 + i * 12.4;
      txt(d, a, 108, yy, { w: 64, b: i === 3 });
      txt(d, b, 191, yy, { a: 'right', b: i > 3 });
      if (i < 6) {
        line(d);
        d.line(105, yy + 5, 194, yy + 5);
      }
    });
  }
  foot(d);
  return [d, fname(S.projekt.nr, 'Bilaga 1', ymd(dat)) + '.pdf', 'Bilaga 1 är klar'];
};
const protPdf = async () => {
  const d = nyPdf(),
    lg = await logo(),
    o = get(po),
    p = S.prot[po] || { fas: [], rooms: [] },
    PJ = S.projekt,
    SG = inf().sign || PJ.sign,
    KT = tfKort(phase),
    vis = l => (l || []).filter(m => m.p <= phase),
    all = [...p.fas.map(f => f.marks), ...p.rooms.flatMap(r => Object.values(r.c))].flat();
  const top = () => d.addImage(lg, 'JPEG', 154, 11, 40, 5.46, 'lg');
  top();
  if (p.fran && !p.koll)
    txt(d, 'Utkast: hämtade markeringar är inte kontrollerade på plats.', 16, 12, {
      s: 9,
      b: 1,
      c: [138, 47, 92],
      w: 130,
    });
  if (p.fas.some(f => f.gam))
    txt(
      d,
      'Äldre fasadfoton ingår, tagna vid besiktning ' +
        [...new Set(p.fas.map(f => f.gam).filter(Boolean))].join(', ') +
        '.',
      16,
      17.5,
      { s: 8, c: GR, w: 130 },
    );
  band(d, 22, 17, [
    [58, 'Protokoll', 'Besiktningsprotokoll'],
    [42, 'Projektnummer', PJ.nr],
    [40, 'Objektsnummer', o.nr],
    [38, 'Antal bilagor', bilN()],
  ]);
  const cell = (x, y, w, h, t, v) => {
      line(d);
      d.rect(x, y, w, h);
      txt(d, t, x + 2, y + 4, { s: 7.5, c: GR });
      txt(d, v, x + 2, y + 9, { s: 9.5, w: w - 4 });
    },
    T = 178 / 3,
    WH = [255, 255, 255],
    segRad = (l, x, y, w, s = 9.5, min = 6) => {
      if (!l.length) return;
      const t = l.map(([v], i) => String(v ?? '') + (i < l.length - 1 ? ', ' : ''));
      d.setFont('helvetica', 'normal');
      let z = s;
      d.setFontSize(z);
      const W = () => t.reduce((a, v) => a + d.getTextWidth(v), 0);
      while (z > min && W() > w) d.setFontSize((z -= 0.5));
      for (let i = 0; i < t.length; i++) {
        txt(d, t[i], x, y, { s: z, c: rgb(tfFarg(l[i][1])) });
        x += d.getTextWidth(t[i]);
      }
    };
  [
    ['Fastighet', o.fast],
    ['Objektsadress', o.adr],
    ['Objektstyp', o.typ],
  ].forEach(([a, b], i) => cell(16, 39 + i * 12, 89, 12, a, b));
  const ag = mott(o)[0];
  cell(
    105,
    39,
    89,
    36,
    'Fastighetsägare',
    [ag.namn, ag.namn && ag.gata, ag.namn && (ag.pnr + ' ' + ag.ort).trim()].filter(Boolean).join('\n'),
  );
  const kp = konv(o),
    kr = kp ? [konN(o), kp.tel, kp.epost].filter(Boolean) : [];
  if (kr.length) {
    txt(d, 'Kontaktperson', 107, 62.5, { s: 7.5, c: GR });
    kr.forEach((t, i) => {
      let s = 9;
      for (; s > 5; s -= 0.5) {
        d.setFont('helvetica', 'normal');
        d.setFontSize(s);
        if (d.getTextWidth(t) <= 85) break;
      }
      txt(d, t, 107, 66.3 + i * 3.7, { s });
    });
  }
  cell(16, 75, 89, 15, 'Telefon och e-post', [agv(o).tel, agv(o).epost].filter(Boolean).join('\n'));
  cell(105, 75, 89, 15, 'Anledning till besiktning', PJ.anl || '');
  [
    ['Undergrund', o.und],
    ['Grundläggning', o.grl],
    ['Stommaterial', o.stom],
    ['Bjälklag', !o.bjk || o.bjk === 'som stommen' ? o.stom : o.bjk],
    ['Fasadmaterial', o.fas],
    ['Övrigt', o.kan],
  ].forEach(([a, b], i) => cell(16 + (i % 3) * T, 90 + (i > 2 ? 12 : 0), T, 12, a, b));
  cell(16, 114, 89, 12, 'Beställare', PJ.best || '');
  cell(105, 114, 89, 12, 'Entreprenör', PJ.entr || '');
  {
    const t0 = 'Närvarande vid besiktningstillfället: ';
    txt(d, t0, 16, 132, { s: 9.5 });
    let nx = 16 + d.getTextWidth(t0),
      ny = 132;
    tfLista()
      .filter(i => i <= phase && inf(i).narv)
      .forEach((i, j, l) => {
        const t = (phase ? tfKort(i) + ' ' : '') + inf(i).narv.trim() + (j < l.length - 1 ? ', ' : ''),
          w = d.getTextWidth(t);
        if (nx + w > 194 && nx > 16) {
          nx = 16;
          ny += 4.3;
        }
        const n = txt(d, t, nx, ny, { s: 9.5, c: rgb(tfFarg(i)), w: 194 - nx });
        if (n > 1) {
          ny += 4.3 * (n - 1);
          nx = 16;
        } else nx += w;
      });
  }
  d.setFillColor(...PL);
  d.rect(16, 139, 178, 12, 'F');
  [0, 1, 2].forEach(b => {
    const x = 16 + b * T,
      R = tfLista().filter(k => tfBas(k) === b),
      RL = R.filter(k => k <= phase),
      RD = RL.filter(k => inf(k).datum),
      ch = k => all.some(m => m.p === k),
      g = R.map(k => tfFn(k)).join(', ');
    txt(d, P[b][0], x + T / 2, 144, { s: 10, c: WH, a: 'center' });
    txt(d, '(markering i ' + g + ')', x + T / 2, 148.6, { s: R.length > 4 ? 7 : 8, c: WH, a: 'center' });
    line(d);
    d.rect(x, 151, T, 68);
    const lv = (t, l, yy) => {
      txt(d, t, x + 3, yy, { s: 9.5 });
      const w = d.getTextWidth(t);
      segRad(l, x + 3 + w, yy, T - 6 - w);
    };
    for (let j = 0; j < Math.max(1, RD.length / 3); j++)
      lv(
        j ? '' : 'Datum: ',
        RD.slice(j * 3, j * 3 + 3).map(k => [inf(k).datum, k]),
        RD.length > 3 ? 155.4 + j * 3.4 : 157,
      );
    lv(
      'Besiktningsman: ',
      RD.map(k => [inf(k).sign || PJ.sign, k]),
      163,
    );
    const bx = (t, fn) => [t, RL.filter(fn).at(-1)];
    [
      bx('Ut- och invändig besiktning utförd', k => inf(k).utf === 'in- och utvändig'),
      bx('Utvändig besiktning utförd', k => inf(k).utf === 'utvändig'),
      bx('Provtryckning utförd', k => inf(k).prov),
      ...(b
        ? [
            bx('Förändring markerat i ' + (R.length > 2 ? 'färgerna ovan' : g), k => inf(k).datum && ch(k)),
            bx('Foto', k => inf(k).datum && fotoOn(k, p)),
            bx('Ingen förändring', k => inf(k).ingen && !ch(k)),
          ]
        : [bx('Foto', k => inf(k).datum && fotoOn(k, p)), bx('Vibrationsmätning ok', k => inf(k).vib)]),
    ].forEach(([t, on], j) => {
      const y = 171 + j * 6;
      d.setDrawColor(...BL);
      d.setLineWidth(0.3);
      d.rect(x + 3, y - 2.8, 3.4, 3.4);
      if (on !== undefined) {
        d.setDrawColor(...rgb(tfFarg(on)));
        d.setLineWidth(0.6);
        d.lines(
          [
            [0.9, 1.1],
            [1.7, -2.4],
          ],
          x + 3.4,
          y - 1.2,
        );
      }
      txt(d, t, x + 8.5, y, { s: 8.5, w: T - 10 });
    });
    line(d);
    d.line(x, 205, x + T, 205);
    txt(d, 'Protokoll till fastighetsägare:', x + 3, 210, { s: 8, c: GR });
    const U = RL.filter(k => inf(k).sk).map(k => [inf(k).sk + (inf(k).via ? ' via ' + inf(k).via : ''), k]);
    const per = U.length > 2 ? 2 : 1,
      rd = Math.ceil(U.length / per);
    for (let j = 0; j < rd; j++)
      segRad(U.slice(j * per, j * per + per), x + 3, (rd > 1 ? 213.7 : 215.5) + j * 3.6, T - 6, rd > 1 ? 8.5 : 9.5);
  });
  d.setFillColor(...PL);
  d.rect(16, 223, 178, 7, 'F');
  txt(d, 'Anmärkning', 18.5, 227.8, { s: 10, c: WH });
  {
    const L = tfLista(),
      h = 36 / L.length;
    L.forEach((k, i) => {
      line(d);
      d.rect(16, 230 + i * h, 178, h);
      if (k <= phase && inf(k).anm) {
        const y0 = Math.min(4, h / 2 - 0.2);
        let s = 8.5;
        for (; s > 4.5; s -= 0.5) {
          d.setFont('helvetica', 'normal');
          d.setFontSize(s);
          if (y0 + (d.splitTextToSize(inf(k).anm, 173).length - 1) * s * RADH + 0.7 <= h) break;
        }
        txt(d, inf(k).anm, 18.5, 230 + i * h + y0, { s, w: 173, c: rgb(tfFarg(k)) });
      }
    });
  }
  txt(
    d,
    'Besiktning utförd enligt SS 460 48 60 Vibration och stöt – Syneförrättning – Arbetsmetod för besiktning av byggnader och anläggningar i samband med vibrationsalstrande verksamhet. Syftet är att ge underlag för att kontrollera om förändringar uppstått under viss tid och i så fall till vilken omfattning. Protokoll och fotografier arkiveras för att användas vid kommande besiktningstillfällen.',
    16,
    270.5,
    { s: 8, c: GR, w: 178 },
  );
  d.addPage();
  top();
  txt(d, 'Begrepp och teckenförklaring', 16, 30, { s: 15 });
  d.setFillColor(...PL);
  d.rect(16, 35, 178, 7.5, 'F');
  [
    [18.5, 'Symbol'],
    [44, 'Betydelse'],
    [96.5, 'Symbol'],
    [122, 'Betydelse'],
  ].forEach(([x, t]) => txt(d, t, x, 40, { c: WH }));
  const up = s => s[0].toUpperCase() + s.slice(1),
    LE = [
      '0',
      'ANV',
      'B',
      'BL',
      'D',
      'DD',
      'DR',
      'ET',
      'FL',
      'FS',
      'GEN',
      'GG',
      'K',
      'KOND',
      'KR',
      'KS',
      'L',
      'LM',
      'NM',
      'P',
      'STV',
      'SWC',
      'T',
      null,
    ],
    RI = [
      'TL',
      'TS',
      'UF',
      'UU',
      'VS',
      'H',
      'F',
      'M',
      'G',
      'S',
      'NÄT',
      'SER',
      'pil',
      'urfall',
      'skymd',
      'saknas',
      'X',
      'X i',
      'tegel',
      'sb',
      'sbr',
      'R',
      'Rep',
      'otat',
    ];
  [LE, RI].forEach((l, c) =>
    l.forEach((k, i) => {
      const x = 16 + c * 78,
        w = c ? 100 : 78,
        y = 42.5 + i * 7.8;
      line(d);
      d.rect(x, y, 25.5, 7.8);
      d.rect(x + 25.5, y, w - 25.5, 7.8);
      if (!k) return;
      if (SY[k]) marksPdf(d, [symAt(k, 0, 0, 260, 150)], x + 3, y + 1.2, 0.036, 0);
      else if (k === 'X i') {
        marksPdf(d, [{ p: 0, t: 'k', x: 0, y: 0, s: k }], x + 6, y + 3.9, 0.085, 0);
        txt(d, ', m, y, s', x + 9.2, y + 5.2, { s: 9 });
      } else txt(d, k, x + 2.5, y + 5.2, { b: 1, s: 9.5 });
      txt(
        d,
        SY[k]
          ? up(SY[k])
          : k === 'X i'
            ? 'Spräckt glasruta: inner, mellan, ytter, saknas'
            : up(C[k]) + (k === '0' ? ' *' : ''),
        x + 28,
        y + 5.2,
        { s: 9, w: w - 29 },
      );
    }),
  );
  [
    '* Då endast takruta markerats med noll innebär detta att hela rummet är utan anmärkning.',
    '- Ytor och markeringar återges inte skalenligt. Sprickors längd och bredd är uppskattade.',
    '- Utrymmen och ytor som markerats med ET och Dolt beaktas inte vid kommande besiktningar.',
    '- Tork- och fogsprickor i trämaterial, intill lister och foder noteras normalt inte.',
    '- Kärvande fönster och dörrar, knarr eller svikt i golv noteras normalt inte.',
    '- Färgkoder: ' +
      tfLista()
        .map(k => tfFn(k, 1) + ' = ' + tfNamn(k).toLowerCase())
        .join(', ') +
      '.',
  ].forEach((t, i) => txt(d, t, 16, 237 + i * 5.4, { s: 9 }));
  let bil = 0;
  const HL = bilT(),
    HH = bilH(),
    FT = 32 + HH,
    FS = Math.min(60, (286 - FT) / 4),
    hb = f => {
      d.addPage();
      top();
      bil++;
      const D = i => inf(i).datum || '',
        K = i => inf(i).tid || '',
        V = i => [inf(i).vader, inf(i).temp && inf(i).temp + ' °C'].filter(Boolean).join(', '),
        G = i => inf(i).sign || PJ.sign || '',
        cols = f
          ? [
              [26, 'Projektnummer', PJ.nr],
              [23, 'Objektsnummer', o.nr],
              [26, 'Datum', D],
              [18, 'Klockslag', K],
              [44, 'Väder', V],
              [22, 'Signatur', G],
              [19, 'Bilaga', bil],
            ]
          : [
              [40, 'Projektnummer', PJ.nr],
              [38, 'Objektsnummer', o.nr],
              [38, 'Datum', D],
              [34, 'Signatur', G],
              [28, 'Bilaga', bil],
            ];
      d.setFillColor(...PL);
      d.rect(16, 22, 178, 7, 'F');
      let x = 16;
      for (const [w, t, v] of cols) {
        txt(d, t, x + 2.5, 26.8, { s: 8, c: WH });
        line(d);
        d.rect(x, 29, w, HH);
        if (typeof v === 'function')
          HL.forEach((i, j) => {
            let s = String(v(i)),
              z = 9;
            d.setFont('helvetica', 'normal');
            d.setFontSize(z);
            while (z > 7 && d.getTextWidth(s) > w - 4) d.setFontSize((z -= 0.5));
            while (s.length > 1 && d.getTextWidth(s) > w - 4) s = s.slice(0, -2) + '…';
            txt(d, s, x + 2.5, 33.3 + j * 4, { s: z, c: rgb(tfFarg(i)) });
          });
        else txt(d, String(v ?? ''), x + 2.5, 30.3 + HH / 2, { s: 10 });
        x += w;
      }
    };
  p.fas.forEach((f, i) => {
    if (i % 8 === 0) hb(1);
    const j = i % 8,
      k = Math.min(86, ((FS - 4) * 1000) / f.h) / 1000,
      w = 1000 * k,
      x = 16 + (j % 2) * 92 + (86 - w) / 2,
      y = FT + (j >> 1) * FS;
    d.addImage(f.src, 'JPEG', x, y, w, f.h * k, f.id, 'FAST');
    marksPdf(d, vis(f.marks), x, y, k, 0);
  });
  const RW = [21, 21, 21, 21, 21, 21, 21, 31];
  for (const sid of rumSidor(p)) {
    hb(0);
    let x = 16;
    ['Rum', ...SIDES.map(s => s[1]), 'Anmärkning'].forEach((t, j) => {
      line(d);
      d.rect(x, FT, RW[j], 8);
      txt(d, t, x + 1.5, FT + 5.3, { s: 8.5 });
      x += RW[j];
    });
    let y = FT + 8;
    for (const it of sid) {
      if (it.t !== 'r') {
        if (it.t === 'h') {
          d.setFillColor(219, 201, 225);
          d.rect(16, y, 178, 8, 'F');
        }
        line(d);
        d.rect(16, y, 178, 8);
        txt(d, it.txt, 18, y + 5.4, it.t === 'h' ? { s: 9.5, b: 1 } : { s: 9, c: GR });
        y += 8;
        continue;
      }
      const r = it.r;
      x = 16;
      [rumNamn(r), ...SIDES.map(s => vis(r.c[s[0]])), r.anm].forEach((v, j) => {
        line(d);
        d.rect(x, y, RW[j], it.h);
        if (Array.isArray(v)) marksPdf(d, v, x + 0.5, y + 2.9, 0.019, 1);
        else txt(d, v, x + 1.5, y + 6, { s: it.s, w: RW[j] - 3 });
        x += RW[j];
      });
      y += it.h;
    }
  }
  foot(d);
  return [d, fname([PJ.nr, o.nr].filter(Boolean).join('-'), KT, ymd(inf().datum), SG) + '.pdf', 'Protokollet är klart'];
};
const saveFile = async (name, blob) => {
  if (window.claude?.use) {
    const dl = await Promise.race([window.claude.use('downloads'), new Promise(ok => setTimeout(ok, 10000))]);
    if (!dl) throw Error('dl');
    await dl.save({ filename: name, data: blob });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
const makePdf = async (fn, efter) => {
  if (busy) return;
  busy = true;
  toast('Skapar PDF …');
  let step = 0,
    klar = false;
  try {
    const [d, name, t] = await fn(),
      b = d.output('blob');
    step = 1;
    await saveFile(name, b);
    klar = true;
    const x = efter ? await efter(b, name) : '';
    toast(
      `${t}: ${d.getNumberOfPages()} sidor, ${mb(b.size)}.${x || ''}${nosave ? ' Kom ingen fil? Öppna appen från datorn i stället.' : ''}`,
    );
  } catch (e) {
    console.error(e);
    toast(
      step
        ? 'PDF-filen sparades inte. Försök igen och godkänn nedladdningen.'
        : 'PDF-filen kunde inte skapas. Spara projektfilen och skicka den till Rasmus.',
    );
  } finally {
    busy = false;
  }
  return klar;
};
