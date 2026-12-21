const photo = async f => {
  const u = URL.createObjectURL(f);
  try {
    const i = new Image();
    i.src = u;
    await i.decode();
    const k = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)),
      c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k);
    c.height = Math.round(i.naturalHeight * k);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    const src = c.toDataURL('image/jpeg', 0.82),
      hh = Math.round((1000 * c.height) / c.width);
    c.width = c.height = 0;
    return { src, h: hh, kb: [f.size, Math.round(src.length * 0.75)] };
  } catch {
    toast('Bilden kunde inte läsas. Prova en JPG- eller PNG-bild.');
    return null;
  } finally {
    URL.revokeObjectURL(u);
  }
};

/* skiss av fasadfoto: blyertslinjer ovanpå en svartvit, ljusare bild med hög kontrast. Linjerna: varje punkt delas med medelnivån runt den, så att kanter, plåt och panel blir streck och platta ytor vita. Lätt skiss (3) behåller mycket av bilden, Skiss (2) är mest linjer med lite ton kvar så att anmärkningarna syns tydligt */
const SKV = [
  ['3', 'Lätt skiss'],
  ['2', 'Skiss'],
  ['0', 'Foto'],
];
const skissa = (c, n) => {
  const w = c.width,
    h = c.height,
    x = c.getContext('2d'),
    im = x.getImageData(0, 0, w, h),
    d = im.data,
    N = w * h,
    g = new Float32Array(N),
    hi = new Uint32Array(256),
    [ga, ko, lyft, a] = n === 2 ? [0.5, 1.2, 0.85, 1] : [0.6, 1.4, 0.25, 0.7];
  for (let i = 0; i < N; i++) {
    g[i] = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255;
    hi[Math.round(g[i] * 255)]++;
  }
  let lo = 0,
    up = 255;
  for (let c = 0; lo < 255 && (c += hi[lo]) < N * 0.01;) lo++;
  for (let c = 0; up > 0 && (c += hi[up]) < N * 0.01;) up--;
  const sp = Math.max(0.1, (up - lo) / 255);
  const box = (a, r) => {
    const t = new Float32Array(N),
      o = new Float32Array(N),
      k = 1 / (2 * r + 1),
      X = i => Math.min(w - 1, Math.max(0, i)),
      Y = j => Math.min(h - 1, Math.max(0, j));
    for (let y = 0; y < h; y++) {
      const b = y * w;
      let s = 0;
      for (let i = -r; i <= r; i++) s += a[b + X(i)];
      for (let i = 0; i < w; i++) {
        t[b + i] = s * k;
        s += a[b + X(i + r + 1)] - a[b + X(i - r)];
      }
    }
    for (let i = 0; i < w; i++) {
      let s = 0;
      for (let j = -r; j <= r; j++) s += t[Y(j) * w + i];
      for (let y = 0; y < h; y++) {
        o[y * w + i] = s * k;
        s += t[Y(y + r + 1) * w + i] - t[Y(y - r) * w + i];
      }
    }
    return o;
  };
  const r = Math.max(1, Math.round((6 * Math.max(w, h)) / 1400)),
    b = box(box(box(g, r), r), r);
  for (let i = 0; i < N; i++) {
    const v = Math.min(1, (g[i] + 0.05) / (b[i] + 0.05)) ** 2,
      L = 1 - 0.7 * Math.max(0, (1 - v - 0.1) / 0.9),
      t = Math.min(1, Math.max(0, 0.5 + (Math.min(1, Math.max(0, (g[i] - lo / 255) / sp)) ** ga - 0.5) * ko));
    d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = Math.round(255 * (lyft + (1 - lyft) * t) * (1 - a * (1 - L)));
    d[4 * i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
};
const skiss = async (src, n) => {
  try {
    const i = new Image();
    i.src = src;
    await i.decode();
    const c = document.createElement('canvas');
    c.width = i.naturalWidth;
    c.height = i.naturalHeight;
    c.getContext('2d').drawImage(i, 0, 0);
    const u = skissa(c, n).toDataURL('image/jpeg', 0.85);
    c.width = c.height = 0;
    return u;
  } catch (e) {
    console.error(e);
    toast(`Skissen kunde inte göras (${e.name || 'fel'}). Fotot används.`);
    return null;
  }
};
