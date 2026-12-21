/* lagring i webbläsaren */
const idb = () =>
  (dbp ??= new Promise((ok, no) => {
    try {
      const r = indexedDB.open('riskproto', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('s');
      r.onsuccess = () => {
        // stänger webbläsaren anslutningen öppnas en ny vid nästa sparning
        r.result.onclose = () => {
          dbp = null;
        };
        ok(r.result);
      };
      r.onerror = () => no(r.error);
    } catch (e) {
      no(e);
    }
  }));
// p:<id> är projektet, m:<id> ett sammandrag till startsidan och sökningen, b:<id>:<nyckel> ett foto.
// I p: står en hänvisning (REF + nyckel) där fotot ska vara, så att en ändrad text inte skriver om alla foton.
// Projekt sparade före 2026-12-21c har fotona direkt i p:. De läses som förut och delas upp vid nästa sparning
let nosave = false,
  mem = null,
  M = [],
  kopiaD = '',
  kopiaT = '',
  auto = null,
  at = 0;
/* osparat: ändrat efter senaste projektfil (sparad) och senaste kopian av alla projekt (kopiaT) */
const osaker = s => !!s.andr && s.andr > [s.sparad || '', kopiaT].sort().at(-1);
/* version: samma text står i version.txt. Ändras vid varje publicering så att appen kan se att en nyare version finns */
const VER = '{{VERSION}}';
$('#info').textContent += ' Version ' + VER + '.';
const INFO = $('#info').textContent,
  info = t => {
    const i = $('#info');
    i.classList.toggle('stop', !!t);
    i.textContent = t || INFO;
  };
const rq = q =>
  new Promise((ok, no) => {
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
const las = async f => rq(f((await idb()).transaction('s').objectStore('s')));
const skriv = async f => {
  const t = (await idb()).transaction('s', 'readwrite');
  return new Promise((ok, no) => {
    t.oncomplete = ok;
    t.onerror = t.onabort = () => no(t.error);
    f(t.objectStore('s'));
  });
};
const REF = '\0b:',
  arRef = v => typeof v === 'string' && v.startsWith(REF),
  fotoN = (id, ref) => 'b:' + id + ':' + ref.slice(REF.length),
  fotoR = id => IDBKeyRange.bound('b:' + id + ':', 'b:' + id + ':~');
let fotoI = { id: null, m: new Map() }; // det öppna projektets foton: foto -> hänvisning
const DB = {
  all: async () => (mem ? [...mem.values()].map(x => x.m) : las(o => o.getAll(IDBKeyRange.bound('m:', 'm:~')))),
  // oppen: projektet ska visas och ändras, så kom ihåg vilka foton som redan är sparade
  async get(id, oppen) {
    if (mem) return klon(mem.get(id)?.s);
    const o = (await idb()).transaction('s').objectStore('s'),
      p = await rq(o.get('p:' + id)),
      refs = new Set();
    klon(p, v => (arRef(v) && refs.add(v), v));
    const foto = new Map(await Promise.all([...refs].map(async r => [r, await rq(o.get(fotoN(id, r)))])));
    if (oppen) fotoI = { id, m: new Map([...foto].map(([r, v]) => [v, r])) };
    return klon(p, v => (arRef(v) ? (foto.get(v) ?? null) : v));
  },
  async put(s) {
    const m = sum(s);
    if (mem) mem.set(s.id, { s: klon(s), m });
    else {
      const forr = fotoI.id === s.id ? fotoI.m : new Map(),
        foto = new Map(),
        p = klon(s, v => {
          if (typeof v !== 'string' || !v.startsWith('data:image/')) return v;
          if (!foto.has(v)) foto.set(v, forr.get(v) ?? REF + uid());
          return foto.get(v);
        });
      fotoI = { id: s.id, m: foto };
      // vad som redan finns läses i samma transaktion, så att en annan flik aldrig kan lämna projektet utan ett foto
      await skriv(o => {
        o.getAllKeys(fotoR(s.id)).onsuccess = e => {
          const finns = new Set(e.target.result);
          for (const [v, r] of foto) if (!finns.delete(fotoN(s.id, r))) o.put(v, fotoN(s.id, r));
          for (const n of finns) o.delete(n);
          o.put(p, 'p:' + s.id);
          o.put(m, 'm:' + s.id);
        };
      });
    }
    M = [...M.filter(x => x.id !== s.id), m];
    flikar.postMessage(s.id);
  },
  async del(id) {
    if (mem) mem.delete(id);
    else
      await skriv(o => {
        o.delete('p:' + id);
        o.delete(fotoR(id));
        o.delete('m:' + id);
      });
    M = M.filter(x => x.id !== id);
  },
};
const sum = s => {
  const g = S;
  S = s;
  try {
    const v = s.versions.at(-1),
      sk = o => tfSist(s.prot[o.id]?.info),
      be = s.objs.filter(o => besAkt(o) || sk(o) !== undefined);
    return {
      id: s.id,
      nr: s.projekt.nr,
      namn: s.projekt.namn,
      best: s.projekt.best,
      ark: s.ark || null,
      andr: s.andr,
      sparad: s.sparad || '',
      rumsb: s.rumsb || [],
      logg: s.logg,
      avs: s.avs,
      brev: s.brev,
      plan: s.objs
        .flatMap(o =>
          Object.keys(o.av || {})
            .filter(k => o.av[k]?.datum && !s.prot[o.id]?.info?.[k]?.datum)
            .map(k => o.av[k].datum),
        )
        .sort(),
      n: s.objs.length,
      mis: s.objs.filter(o => lack(o, FY).length).length,
      ver: v ? { n: v.n, date: v.date } : null,
      ch: diff().length + radCh().length > 0,
      bes: [
        be.length,
        ...[0, 1, 2].map(
          k =>
            be.filter(o =>
              Object.keys(s.prot[o.id]?.info || {}).some(x => tfBas(+x) === k && s.prot[o.id].info[x]?.datum),
            ).length,
        ),
      ],
      objs: sorted().map(o => {
        const p = s.prot[o.id],
          k = sk(o);
        return {
          id: o.id,
          nr: o.nr,
          fast: o.fast,
          adr: o.adr,
          inneh: p ? p.fas.length + p.rooms.length : 0,
          b: k === undefined ? null : { k, d: p.info[k].datum },
        };
      }),
    };
  } finally {
    S = g;
  }
};
const write = async s => {
  try {
    await DB.put(s);
    if (nosave && !mem) {
      nosave = false;
      info();
    }
  } catch (e) {
    console.error(e);
    nosave = true;
    info(
      'De senaste ändringarna kunde inte sparas. Välj Spara projektfil under objektlistan så att inget går förlorat.',
    );
  }
};
const save = () => {
  badge();
  if (!S.id || S.ark) return;
  const n = new Date().toISOString();
  if (!osaker(S)) S.osp = n;
  S.andr = n;
  clearTimeout(st);
  const s = S;
  st = setTimeout(() => {
    st = 0;
    write(s);
  }, 250);
  if (auto?.ok && auto.id === S.id) {
    clearTimeout(at);
    at = setTimeout(autoSkriv, 3000);
  }
};
const flush = async () => {
  if (st) {
    clearTimeout(st);
    st = 0;
    await write(S);
  }
};
addEventListener('pagehide', flush);
/* samma projekt i flera flikar: har en annan flik sparat något nyare läses det in här, så att det inte skrivs över. Väntar en egen ändring på att sparas (st) rörs inget */
const flikar = new BroadcastChannel('riskanalys');
const synk = async () => {
  const id = S.id;
  if (!id || mem || st) return;
  try {
    const m = await las(o => o.get('m:' + id));
    if (!(m?.andr > S.andr)) return;
    const s = await DB.get(id, true);
    if (!s || S.id !== id || st || !(s.andr > S.andr)) return;
    S = nor(s);
    await parkLas(id);
    mode = hist = mi = null;
    pts = [];
    if (!get(sel)) sel = null;
    if ($('#ed').open) $('#ed').close();
    render();
    toast('Projektet ändrades i en annan flik. Här visas den senaste versionen.');
  } catch (e) {
    console.error(e);
  }
};
flikar.onmessage = e => {
  if (e.data === S.id) synk();
};
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') synk();
});
addEventListener('beforeunload', e => {
  if (nosave && (S.objs.length || S.bg || mem?.size)) e.preventDefault();
});
// kopierar objekt och listor men delar texterna, så att fotona inte dubbleras i minnet
// blad: byter ut enstaka värden på vägen
const klon = (v, blad = x => x) =>
  Array.isArray(v)
    ? v.map(x => klon(x, blad))
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, klon(x, blad)]))
      : blad(v);
const keep = () => {
  hist = klon(S);
};
const toast = (m, undo, knapp = 'Ångra') => /* undo: true ångrar i projektet, en funktion körs som den är */ {
  clearTimeout(tt);
  const t = $('#toast');
  t.innerHTML = '<span></span>' + (undo ? `<button>${knapp}</button>` : '');
  t.firstChild.textContent = m;
  t.hidden = false;
  if (typeof undo === 'function')
    t.lastChild.onclick = () => {
      t.hidden = true;
      undo();
    };
  else if (undo) {
    const h = hist;
    t.lastChild.onclick = () => {
      S = h;
      t.hidden = true;
      if (!get(sel)) sel = null;
      save();
      render();
    };
  }
  tt = setTimeout(
    () => {
      t.hidden = true;
    },
    undo ? 9000 : 3500,
  );
};
const sorted = () => [...S.objs].sort((a, b) => a.nr.localeCompare(b.nr, 'sv', { numeric: true }));
const get = id => S.objs.find(o => o.id === id);
const nextNr = () => String(Math.max(0, ...S.objs.map(o => parseInt(o.nr) || 0)) + 1);
