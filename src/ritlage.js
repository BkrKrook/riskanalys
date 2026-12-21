/* ritläge */
let E = null,
  tool = 'l',
  code = 'F',
  sym = 'skymd',
  cur = null;
/* snabbvalen: koderna sorteras efter hur ofta de har satts ut på den här enheten. Ordningen bestäms när ritläget öppnas, så knapparna står still medan man ritar */
const kodN = (() => {
  try {
    return JSON.parse(localStorage.getItem('kodfrekv')) || {};
  } catch {
    return {};
  }
})();
let kodO = Object.keys(C);
const kodSort = () => {
  kodO = Object.keys(C)
    .map((c, i) => [c, i])
    .sort((a, b) => (kodN[b[0]] || 0) - (kodN[a[0]] || 0) || a[1] - b[1])
    .map(x => x[0]);
};
kodSort();
const sv = $('#eds');
const drawEd = () => {
  vb();
  sv.innerHTML = `<rect width="1000" height="${E.h}" fill="#fff"/>${E.bg}${E.marks.map(m => mark(m, E.cell)).join('')}<g id="live"></g>`;
  $('#edp').innerHTML = segs();
  $('#tpen').setAttribute('aria-pressed', tool === 'l');
  $('#tsud').setAttribute('aria-pressed', tool === 'x');
  const x = $('#codes').scrollLeft;
  $('#codes').innerHTML = kodO
    .map(c => `<button data-k="${c}" title="${esc(C[c])}" aria-pressed="${tool === 'k' && c === code}">${c}</button>`)
    .join('');
  $('#codes').scrollLeft = x;
  $('#syms').innerHTML = Object.entries(SY)
    .map(
      ([s, t]) =>
        `<button data-s="${s}" aria-label="${t}" title="${t}" aria-pressed="${tool === 's' && s === sym}">${symSvg(s)}</button>`,
    )
    .join('');
  $('#chelp').textContent =
    tool === 's'
      ? `${SY[sym][0].toUpperCase() + SY[sym].slice(1)}. Dra i bilden, eller tryck en gång för standardstorlek.`
      : tool === 'k'
        ? `${code}: ${C[code]}. Tryck i bilden där koden ska stå.`
        : tool === 'x'
          ? `Tryck på det som ska bort. Bara markeringar från ${tfBest(phase)} går att sudda.`
          : 'Rita med finger, mus eller penna. Välj en kod för att sätta ut den.';
};
/* zoom i ritläget: viewBox visar en del av bilden. Knapparna − och +, två fingrar nyper och drar, rullhjulet flyttar och Ctrl + rullhjulet zoomar. Ett finger ritar som förut */
let ez = { z: 1, x: 0, y: 0 },
  gest = null;
const tp = new Map();
const vb = () => {
  sv.setAttribute('viewBox', `${ez.x} ${ez.y} ${1000 / ez.z} ${E.h / ez.z}`);
  $('#tzut').disabled = ez.z <= 1;
  $('#tzin').disabled = ez.z >= 6;
};
const geo = () => {
  const r = sv.getBoundingClientRect(),
    s = Math.min(r.width / 1000, r.height / E.h) * ez.z;
  return { s, ox: r.left + (r.width - (1000 * s) / ez.z) / 2, oy: r.top + (r.height - (E.h * s) / ez.z) / 2 };
};
const ezSatt = (z, u, v, X, Y) => {
  ez.z = Math.min(6, Math.max(1, z));
  const { s, ox, oy } = geo();
  ez.x = Math.min(1000 - 1000 / ez.z, Math.max(0, u - (X - ox) / s));
  ez.y = Math.min(E.h - E.h / ez.z, Math.max(0, v - (Y - oy) / s));
  vb();
};
const zoomA = (z, X, Y) => {
  const { s, ox, oy } = geo();
  ezSatt(z, ez.x + (X - ox) / s, ez.y + (Y - oy) / s, X, Y);
};
const zoomM = f => {
  const r = sv.getBoundingClientRect();
  zoomA(ez.z * f, r.left + r.width / 2, r.top + r.height / 2);
};
const gMitt = () => {
  const [a, b] = [...tp.values()];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1]) || 1];
};
const openEd = (title, marks, h, bg, cell, u) => {
  E = { marks, h, bg, cell, u };
  ez = { z: 1, x: 0, y: 0 };
  gest = null;
  tp.clear();
  ktab(false);
  tool = 'l';
  kodSort();
  $('#codes').scrollLeft = 0;
  $('#edt').textContent = title;
  $('#toast').hidden = true;
  drawEd();
  $('#ed').showModal();
};
const pt = e => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(sv.getScreenCTM().inverse());
  return [Math.round(Math.max(0, Math.min(1000, p.x))), Math.round(Math.max(0, Math.min(E.h, p.y)))];
};
const near = (m, [x, y]) =>
  m.t === 's'
    ? Math.min(
        ...segm(m).map(([a, b, c, d]) =>
          near(
            {
              t: 'l',
              pts: [
                [a, b],
                [c, d],
              ],
            },
            [x, y],
          ),
        ),
      )
    : m.t === 'k'
      ? Math.hypot(m.x - x, m.y - y)
      : Math.min(
          ...m.pts.map((p, i) => {
            const q = m.pts[i + 1] || p,
              dx = q[0] - p[0],
              dy = q[1] - p[1],
              l = dx * dx + dy * dy,
              t = l ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l)) : 0;
            return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy);
          }),
        );
sv.onpointerdown = e => {
  if (e.pointerType === 'touch') {
    tp.set(e.pointerId, [e.clientX, e.clientY]);
    if (tp.size > 1) {
      e.preventDefault();
      cur = null;
      $('#live').innerHTML = '';
      if (tp.size === 2) {
        const [X, Y, d] = gMitt(),
          { s, ox, oy } = geo();
        gest = { d, z: ez.z, u: ez.x + (X - ox) / s, v: ez.y + (Y - oy) / s };
      }
      return;
    }
  }
  if (gest || S.ark || cur || e.button || ($('#ponly').checked && e.pointerType !== 'pen')) return;
  e.preventDefault();
  const p = pt(e);
  if (tool === 'k' || tool === 'x') {
    cur = { id: e.pointerId, t: tool, p };
    return;
  }
  try {
    sv.setPointerCapture(e.pointerId);
  } catch {}
  cur = {
    id: e.pointerId,
    m: tool === 's' ? { p: phase, t: 's', s: sym, pts: [p, p] } : { p: phase, t: 'l', pts: [p] },
  };
};
sv.onpointermove = e => {
  if (tp.has(e.pointerId)) {
    tp.set(e.pointerId, [e.clientX, e.clientY]);
    if (gest && tp.size > 1) {
      const [X, Y, d] = gMitt();
      ezSatt((gest.z * d) / gest.d, gest.u, gest.v, X, Y);
      return;
    }
  }
  if (!cur || e.pointerId !== cur.id || cur.t) return;
  if (cur.m.t === 's') {
    cur.m.pts[1] = pt(e);
    $('#live').innerHTML = mark(cur.m, E.cell);
    return;
  }
  const ev = e.getCoalescedEvents?.() || [];
  for (const c of ev.length ? ev : [e]) {
    const p = pt(c),
      l = cur.m.pts.at(-1);
    if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= 3) cur.m.pts.push(p);
  }
  $('#live').innerHTML = mark(cur.m, E.cell);
};
sv.onpointerup = sv.onpointercancel = e => {
  tp.delete(e.pointerId);
  if (gest) {
    if (tp.size < 2) gest = null;
    return;
  }
  if (!cur || e.pointerId !== cur.id) return;
  if (cur.t) {
    const { t, p } = cur;
    cur = null;
    if (e.type === 'pointercancel') return;
    if (t === 'k') {
      E.marks.push({ p: phase, t: 'k', x: p[0], y: p[1], s: code });
      kodN[code] = (kodN[code] || 0) + 1;
      tick(E.u);
      try {
        localStorage.setItem('kodfrekv', JSON.stringify(kodN));
      } catch {}
      tool = 'l';
      save();
      drawEd();
      return;
    }
    let b = -1,
      d = E.cell ? 130 : 45;
    E.marks.forEach((m, i) => {
      const n = near(m, p);
      if (m.p === phase && n < d) {
        d = n;
        b = i;
      }
    });
    if (b >= 0) {
      E.marks.splice(b, 1);
      tick(E.u);
      save();
      drawEd();
    }
    return;
  }
  if (cur.m.t === 's') {
    const [a, b] = cur.m.pts;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 20) {
      const w = E.cell ? 360 : 130,
        g = E.cell ? 220 : 80;
      cur.m.pts = symAt(
        sym,
        Math.max(0, Math.min(1000 - w, a[0] - w / 2)),
        Math.max(0, Math.min(E.h - g, a[1] - g / 2)),
        w,
        g,
      ).pts;
    }
  }
  if (cur.m.pts.length > 1) {
    E.marks.push(cur.m);
    tick(E.u);
    if (cur.m.t === 's') tool = 'l';
    save();
  }
  cur = null;
  drawEd();
};
const symSvg = s =>
  `<svg viewBox="0 0 34 22"><path d="${segm(symAt(s, 3, 2, 28, 18))
    .map(([a, b, x, y]) => `M${a} ${b}L${x} ${y}`)
    .join(
      '',
    )}" fill="none" stroke="currentColor" stroke-width="2"${dashed({ s }) ? ' stroke-dasharray="4 3"' : ''}/></svg>`;
const klista = () => {
  const q = nm($('#ksok').value),
    l = [...Object.entries(C).map(([c, t]) => [c, t, 'k']), ...Object.entries(SY).map(([s, t]) => [s, t, 's'])]
      .sort((a, b) => (a[2] === 's') - (b[2] === 's') || a[0].localeCompare(b[0], 'sv'))
      .filter(([c, t, ty]) => !q || nm((ty === 'k' ? c + ' ' : '') + t).includes(q));
  $('#klst').innerHTML =
    l
      .map(
        ([c, t, ty]) =>
          `<button data-${ty === 'k' ? 'kk' : 'ks'}="${esc(c)}">${ty === 'k' ? `<b>${esc(c)}</b>` : symSvg(c)}<span>${esc(t[0].toUpperCase() + t.slice(1))}</span></button>`,
      )
      .join('') || '<p class="mut">Ingen kod matchar.</p>';
};
const ktab = v => {
  $('#ktab').hidden = !v;
  $('#tkod').setAttribute('aria-expanded', v);
  $('#tkod').textContent = v ? 'Stäng listan' : 'Alla koder';
  if (v) {
    $('#ksok').value = '';
    klista();
  }
};
$('#tkod').onclick = () => ktab($('#ktab').hidden);
$('#ksok').oninput = klista;
$('#klst').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.kk !== undefined) {
    code = b.dataset.kk;
    tool = 'k';
  } else {
    sym = b.dataset.ks;
    tool = 's';
  }
  ktab(false);
  drawEd();
};
$('#tpen').onclick = () => {
  tool = 'l';
  drawEd();
};
$('#tsud').onclick = () => {
  tool = 'x';
  drawEd();
};
$('#tund').onclick = () => {
  const i = E.marks.map(m => m.p).lastIndexOf(phase);
  if (i >= 0) {
    E.marks.splice(i, 1);
    tick(E.u);
    save();
    drawEd();
  }
};
$('#codes').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    code = b.dataset.k;
    tool = 'k';
    drawEd();
  }
};
$('#syms').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    sym = b.dataset.s;
    tool = 's';
    drawEd();
  }
};
$('#edp').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    phase = +b.dataset.p;
    drawEd();
  }
};
$('#stok').onclick = () => $('#stopp').close();
$('#edok').onclick = () => $('#ed').close();
$('#tzin').onclick = () => zoomM(1.5);
$('#tzut').onclick = () => zoomM(1 / 1.5);
sv.addEventListener(
  'wheel',
  e => {
    if (!e.ctrlKey && ez.z <= 1) return;
    e.preventDefault();
    if (e.ctrlKey) return zoomA(ez.z * Math.exp(-e.deltaY / 300), e.clientX, e.clientY);
    const { s } = geo();
    ezSatt(ez.z, ez.x + e.deltaX / s, ez.y + e.deltaY / s, geo().ox, geo().oy);
  },
  { passive: false },
);
$('#ed').onclose = () => {
  cur = null;
  render();
};
