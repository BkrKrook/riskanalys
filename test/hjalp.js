// Startar en lokal webbserver och öppnar appen i Chromium, eller i Safaris motor med WEBBLASARE=webkit.
// Appens funktioner ligger i ett eget block och nås inte utifrån. Servern lägger därför till
// window.T på sista raden, bara i testet. T('kod') kör koden inne i appen.
const playwright = require('playwright'),
  http = require('http'),
  fs = require('fs'),
  path = require('path'),
  zlib = require('zlib');
const ROT = path.join(__dirname, '..');
const TYP = { html: 'text/html', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png' };
const SLUT = /\}\n<\/script><\/body><\/html>\s*$/;

exports.las = f => fs.readFileSync(path.join(ROT, f), 'utf8');

exports.starta = async () => {
  const server = http.createServer((q, r) => {
    const f = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
    if (!/^[\w.-]+$/.test(f) || !fs.existsSync(path.join(ROT, f))) {
      r.writeHead(404);
      return r.end();
    }
    let b = fs.readFileSync(path.join(ROT, f));
    if (f === 'index.html') {
      const h = b.toString();
      if (!SLUT.test(h)) throw Error('index.html slutar inte som väntat, test/hjalp.js behöver ändras');
      b = h.replace(SLUT, 'window.T=s=>eval(s);\n}\n</script></body></html>');
    }
    r.writeHead(200, { 'content-type': TYP[f.split('.').pop()] || 'text/plain' });
    r.end(b);
  });
  await new Promise(ok => server.listen(0, ok));
  const url = `http://localhost:${server.address().port}/`,
    browser = await playwright[process.env.WEBBLASARE || 'chromium'].launch();
  const oppna = async ctx => {
    const p = await ctx.newPage();
    p.fel = [];
    p.on('pageerror', e => p.fel.push(e.message));
    p.on('console', m => m.type() === 'error' && p.fel.push(m.text()));
    await p.goto(url);
    await redo(p);
    p.T = s => p.evaluate(s => window.T(s), s);
    return p;
  };
  const redo = p => p.waitForFunction(() => window.T && !document.querySelector('#app').inert);
  return {
    // ny: en tom webbläsarprofil med en flik
    ny: async (val = {}) => {
      const ctx = await browser.newContext({ serviceWorkers: 'block', ...val });
      return oppna(ctx);
    },
    flik: p => oppna(p.context()),
    redo,
    // stänger bara servern, som när täckningen försvinner
    slackServern: () => {
      server.close();
      server.closeAllConnections();
    },
    stang: async () => {
      await browser.close();
      server.closeAllConnections();
      server.close();
    },
  };
};

// PDF:ens text som [{ sida, y, radh, rader }]. y räknas nerifrån, radh är radavståndet, båda i punkter
exports.pdfText = bas64 => {
  const b = Buffer.from(bas64, 'base64'),
    s = b.toString('latin1'),
    ut = [];
  let sida = 0;
  for (const m of s.matchAll(/stream\r?\n/g)) {
    if (s.slice(m.index - 3, m.index) === 'end') continue;
    let t;
    try {
      t = zlib.inflateSync(b.subarray(m.index + m[0].length)).toString('latin1');
    } catch {
      continue;
    }
    if (!t.includes(' Tj')) continue;
    sida++;
    for (const [, radh, y, x] of t.matchAll(/([\d.]+) TL\n[^\n]*\n[\d.-]+ ([\d.-]+) Td\n([\s\S]*?)ET/g))
      ut.push({
        sida,
        y: +y,
        radh: +radh,
        rader: [...x.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(r => r[1].replace(/\\(.)/g, '$1')),
      });
  }
  return ut;
};
