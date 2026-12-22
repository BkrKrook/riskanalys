/* händelser */
$('nav').onclick = e => {
  const b = e.target.closest('button');
  if (b?.dataset.tab === 'hem') return A.hem();
  if (b) {
    if (S.work) for (const t of ['sch', 'ber']) S.work[t] = S.work[t].filter(l => l.length > 1);
    tab = b.dataset.tab;
    mode = null;
    pts = [];
    sel = null;
    render();
    scrollTo(0, 0);
  }
};
const draw = t => {
  if (mode === 'sch' || mode === 'ber') S.work[mode] = S.work[mode].filter(l => l.length > 1);
  sel = null;
  S.work = structuredClone(work());
  S.work[t].push([]);
  mode = t;
  render();
};
const A = {
  tipbort() {
    tipBort = true;
    try {
      localStorage.setItem('hemtips', '1');
    } catch {}
    render();
  },
  ny() {
    if (mode === 'sch' || mode === 'ber') A.klar();
    sel = null;
    mode = 'ny';
    render();
  },
  cancel() {
    mode = null;
    pts = [];
    render();
  },
  rsch() {
    draw('sch');
  },
  rber() {
    draw('ber');
  },
  pback() {
    S.work[mode].at(-1).pop();
    save();
    drawMap();
  },
  klar() {
    const t = mode;
    mode = null;
    S.work[t] = S.work[t].filter(l => l.length > 1);
    save();
    render();
  },
  rensa() {
    keep();
    S.work = { sch: [], ber: [] };
    save();
    render();
    toast('De ritade arbetena är borttagna.', true);
  },
  forslag() {
    keep();
    S.rad = { ...sug().r };
    risk().ok = null;
    save();
    render();
    toast('Förslaget är infört. Granska zonerna och fastställ sedan.', true);
  },
  faststall() {
    if (!risk().omf || !risk().und) {
      toast('Välj omfattning och undergrund först.');
      return;
    }
    if (!S.projekt.sign) {
      toast('Fyll i signatur under Projektets uppgifter först.');
      return;
    }
    keep();
    const k = risk(),
      l = logg(),
      i = l.findIndex(x => x.id === 'detta'),
      q = {
        id: 'detta',
        namn: S.projekt.namn,
        omf: k.omf,
        und: k.und,
        r: { ...rad() },
        eft: l[i]?.eft || {},
        upp: l[i]?.upp || false,
      };
    k.ok = { date: today(), sign: S.projekt.sign };
    if (i < 0) l.push(q);
    else l[i] = q;
    save();
    render();
    toast('Riskavstånden är fastställda.', true);
  },
  skala() {
    sel = null;
    pts = [];
    mode = 'skala';
    render();
    scrollTo(0, 0);
  },
  setskala() {
    const v = parseFloat($('#meter').value.replace(',', '.')),
      d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
    if (!(v > 0) || d < 5) {
      toast('Skriv hur många meter det är mellan punkterna.');
      return;
    }
    keep();
    S.bg.m = v / d;
    mode = null;
    pts = [];
    save();
    render();
    toast(`Skalan är sparad. Kartan är cirka ${Math.round(S.bg.m * 1000)} m bred.`, true);
  },
  async kartbild() {
    if (busy) return;
    busy = true;
    try {
      const c = await mapCanvas(),
        b = await jpegB(c);
      await saveFile(fname(S.projekt.nr, 'Karta', ymd()) + '.jpg', b);
      toast(`Kartbilden är klar, ${mb(b.size)}.`);
    } catch (e) {
      console.error(e);
      toast('Kartbilden sparades inte. Försök igen.');
    } finally {
      busy = false;
    }
  },
  close() {
    sel = null;
    render();
  },
  flytta() {
    mode = 'flytta';
    render();
    scrollTo(0, 0);
  },
  matp() {
    mode = 'matp';
    render();
    scrollTo(0, 0);
  },
  matx() {
    keep();
    delete get(sel).mp;
    save();
    render();
    toast('Mätpunkten sitter vid numret igen.', true);
  },
  'z+'() {
    zoomTill(Math.min(4, zoom * 1.4));
  },
  'z-'() {
    zoomTill(Math.max(ZMIN, zoom / 1.4));
  },
  copy,
  nofoto() {
    keep();
    const o = get(sel);
    Object.assign(o, { foto: null, fkb: null });
    if (o.fran) o.fran = { ...o.fran, foto: false };
    save();
    render();
    toast('Fotot är borttaget.', true);
  },
  del() {
    keep();
    const o = get(sel);
    S.objs = S.objs.filter(x => x !== o);
    delete S.prot[o.id];
    sel = null;
    save();
    render();
    toast(`Objekt ${o.nr} är borttaget.`, true);
  },
  sub() {
    keep();
    const o = get(sel),
      b = o.nr.split('-')[0];
    let msg = '';
    if (!o.nr.includes('-') && !S.objs.some(x => x.nr === b + '-1')) {
      o.nr = b + '-1';
      msg = `${b} heter nu ${b}-1. `;
    }
    const n = Math.max(1, ...S.objs.filter(x => x.nr.startsWith(b + '-')).map(x => +x.nr.split('-')[1] || 0)) + 1,
      q = {
        ...structuredClone({ ...o, foto: null, av: {} }),
        fkb: null,
        mp: null,
        id: uid(),
        nr: b + '-' + n,
        x: Math.min(970, o.x + 50),
        y: Math.max(30, o.y - 45),
      };
    S.objs.push(q);
    save();
    pick(q.id);
    toast(`${msg}${q.nr} är tillagt med samma uppgifter.`, true);
  },
  start() {
    const p = prot(),
      i = ((p.info ??= {})[phase] ??= {});
    tick('i' + phase);
    i.datum = today();
    i.tid = kl(new Date());
    if (!i.utf && /utvändig/.test(get(po).bes)) i.utf = get(po).bes;
    save();
    render();
  },
  pspara() {
    return sparaFil(S);
  },
  async autopa() {
    let h;
    try {
      h = await showSaveFilePicker({
        suggestedName: fname(S.projekt.nr, 'Projekt') + '.json',
        types: [{ description: 'Projektfil', accept: { 'application/json': ['.json'] } }],
      });
    } catch (e) {
      if (e.name !== 'AbortError') {
        console.error(e);
        toast('Autospar fungerar inte här. Öppna appen direkt i Chrome eller Edge.');
      }
      return;
    }
    auto = { id: S.id, h, ok: true };
    try {
      await skriv(o => o.put(h, 'fil:' + S.id));
    } catch (e) {
      console.error(e);
    }
    await autoSkriv();
    if (auto?.ok) {
      render();
      toast(`Projektet sparas nu automatiskt till ${h.name}.`);
    }
  },
  async autofort() {
    const a = auto;
    try {
      a.ok = (await a.h.requestPermission({ mode: 'readwrite' })) === 'granted';
    } catch (e) {
      console.error(e);
      a.ok = false;
    }
    if (a.ok) await autoSkriv();
    render();
    if (!a.ok) toast('Webbläsaren gav inte tillåtelse. Välj Sluta autospara och sedan Spara automatiskt till fil.');
    else toast(`Projektet sparas automatiskt till ${a.h.name}.`);
  },
  async autostopp() {
    const id = auto.id;
    auto = null;
    clearTimeout(at);
    at = 0;
    try {
      await skriv(o => o.delete('fil:' + id));
    } catch (e) {
      console.error(e);
    }
    render();
    toast('Autosparet är avstängt. Filen finns kvar.');
  },
  async pkop() {
    toast(
      (await kopiera(JSON.stringify(S)))
        ? 'Projektet är kopierat. Klistra in det i Anteckningar, spara och öppna det som projektfil.'
        : 'Webbläsaren tillåter inte kopiering härifrån.',
    );
  },
  innej() {
    inn = null;
    render();
  },
  async inja() {
    const { s, m } = inn,
      g = await DB.get(m.id);
    s.id = m.id;
    await DB.put(s);
    await oppna(s.id);
    toast(`${ptit(s)} är ersatt med filen.`, async () => {
      clearTimeout(st);
      st = 0;
      await DB.put(g);
      await oppna(g.id);
    });
  },
  async inkop() {
    const { s } = inn;
    s.id = uid();
    s.projekt.namn = (s.projekt.namn + ' (kopia)').trim();
    await DB.put(s);
    await oppna(s.id);
  },
  async avbrev() {
    const l = valda();
    if (!l.length) return;
    const b = l.filter(o => kanal(o).brev.length);
    if (!b.length) {
      toast('De markerade objekten aviseras via e-post. Välj Öppna mejl i listan.');
      return;
    }
    if (avHinder(b)) return;
    const k = phase,
      n = S.id;
    if ((await makePdf(() => brevPdf(b))) && S.id === n) {
      vant = { typ: 'brev', ids: b.map(o => o.id), nr: b.map(o => o.nr).join(', '), k };
      render();
    }
  },
  forh() {
    const l = avL();
    if (!l.length) return;
    forh = (l.find(x => vald.has(x.id)) || l[0]).id;
    render();
    $('#forh').scrollIntoView({ block: 'nearest' });
  },
  forhx() {
    forh = null;
    render();
  },
  avmark() {
    const l = valda();
    if (!l.length) return;
    const f = l.filter(o => !avi(o).datum || !avi(o).start || !avi(o).slut);
    if (f.length) {
      toast(`Objekt ${f.map(o => o.nr).join(', ')} saknar datum eller tid.`);
      return;
    }
    utsk(l, phase);
  },
  avklar() {
    const v = vant;
    vant = null;
    utsk(v.ids.map(get).filter(Boolean), v.k, v.typ);
  },
  avinte() {
    vant = null;
    render();
  },
  avfyll() {
    const l = valda();
    if (!l.length) return;
    const m = Math.round(+fy.m),
      f = Math.round(+fy.f),
      n = antM(),
      om = Math.ceil(l.length / n);
    if (!fy.d || !fy.s || !(m > 0) || !(f > 0)) {
      toast('Fyll i datum, första starttid, förskjutning och tid per objekt.');
      return;
    }
    const [a, b] = fy.s.split(':').map(Number),
      t0 = a * 60 + b,
      kl = x => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'),
      sist = t0 + (om - 1) * f;
    if (sist + m >= 1440) {
      toast('Alla tider får inte plats samma dag. Markera färre objekt eller korta tiderna.');
      return;
    }
    keep();
    l.forEach((o, i) => {
      const s = t0 + Math.floor(i / n) * f;
      Object.assign(((o.av ??= {})[phase] ??= {}), {
        datum: fy.d,
        start: kl(s),
        slut: kl(s + m),
        man: String((i % n) + 1),
      });
    });
    save();
    render();
    toast(`Tider är ifyllda för ${l.length} objekt. Sista starttid ${kl(sist)}.`, true);
  },
  brevres() {
    keep();
    S.brev = { ...S.brev };
    delete S.brev[phase];
    save();
    render();
    $('#brevd').open = true;
    toast('Brevtexten är återställd.', true);
  },
  hem() {
    return hem();
  },
  arkiv() {
    return flytta(S.id, true);
  },
  aktiv() {
    return flytta(S.id, false);
  },
  nytt() {
    navigator.storage?.persist?.().catch(() => {});
    const senast = f => [...M].sort((a, b) => (b.andr || '').localeCompare(a.andr || '')).find(f),
      f = senast(m => m.avs?.ul);
    S = blank();
    S.id = uid();
    if (f) {
      S.avs = { ...f.avs };
      S.brev = { ...f.brev };
    }
    const rb = senast(m => m.rumsb?.length);
    if (rb) S.rumsb = structuredClone(rb.rumsb);
    ui0();
    tab = 'karta';
    adress(S.id);
    render();
    scrollTo(0, 0);
    $('#pj-nr').focus();
  },
  async tabort() {
    clearTimeout(st);
    st = 0;
    const s = S,
      r = k => IDBKeyRange.bound(k + s.id + ':', k + s.id + ':~');
    let ark = [];
    if (!mem) {
      try {
        for (const k of ['pdm:', 'pdf:']) {
          const n = await las(o => o.getAllKeys(r(k))),
            v = await las(o => o.getAll(r(k)));
          n.forEach((x, i) => ark.push([x, v[i]]));
        }
      } catch (e) {
        console.error(e);
      }
    }
    await DB.del(s.id);
    if (!mem)
      skriv(o => {
        o.delete('fil:' + s.id);
        o.delete(r('pdm:'));
        o.delete(r('pdf:'));
      }).catch(() => {});
    await hem();
    toast(`${ptit(s)} är borttaget.`, async () => {
      await DB.put(s);
      if (ark.length) await skriv(o => ark.forEach(([k, v]) => o.put(v, k))).catch(e => console.error(e));
      if (tab === 'hem') render();
    });
  },
  async kopia() {
    if (busy) return;
    busy = true;
    try {
      const d = ['{"alla":1,"lista":['];
      for (const m of M) d.push((d.length > 1 ? ',' : '') + JSON.stringify(await DB.get(m.id)));
      const n = d.length - 1,
        b = new Blob([...d, ']}'], { type: 'application/json' });
      await saveFile('Alla projekt_' + ymd() + '.json', b);
      kopiaD = today();
      kopiaT = new Date().toISOString();
      if (!mem)
        await skriv(o => {
          o.put(kopiaD, 'kopia');
          o.put(kopiaT, 'kopiaT');
        });
      render();
      toast(`Säkerhetskopian är klar: ${n} projekt, ${mb(b.size)}.`);
    } catch (e) {
      console.error(e);
      toast('Säkerhetskopian sparades inte. Försök igen.');
    } finally {
      busy = false;
    }
  },
  bilaga() {
    return makePdf(bilagaPdf);
  },
  async rapport() {
    if (busy) return;
    busy = true;
    toast('Skapar rapporten …');
    try {
      const b = await raDocx();
      await saveFile(fname(S.projekt.nr, 'Riskanalys', ymd()) + '.docx', b);
      toast(`Rapporten är klar, ${mb(b.size)}. Svara ja om Word frågar om fälten ska uppdateras.`);
    } catch (e) {
      console.error(e);
      toast('Rapporten kunde inte skapas. Spara projektfilen och skicka den till Rasmus.');
    } finally {
      busy = false;
    }
  },
  protpdf() {
    const i = { ...inf() },
      oid = po,
      ph = phase;
    return makePdf(protPdf, async (b, name) =>
      i.sk &&
      (await parkSpara(new File([b], name, { type: 'application/pdf' }), {
        oid,
        onr: get(oid)?.nr || '',
        ph,
        sk: i.sk,
        via: i.via || '',
        till: [],
      }))
        ? (tab === 'besikt' && render(), ' Protokollet är sparat i appen.')
        : '',
    );
  },
  mbny() {
    const n = tfAnt();
    if (n >= TFMAX) return;
    S.projekt.mb = n + 1;
    phase = tfMbK(n + 1);
    save();
    render();
    toast(`${tfNamn(phase)} är tillagd för hela projektet. Markeringar ritas i ${tfFn(phase)}.`);
  },
  mbbort() {
    const n = tfAnt(),
      k = tfMbK(n);
    if (n < 2 || !tfTom(k)) return;
    S.projekt.mb = n - 1;
    if (phase === k) phase = tfMbK(n - 1);
    save();
    render();
    toast(tfNamn(k) + ' är borttagen.');
  },
  protpost() {
    if (protFel() || busy) return;
    const pr = prot(),
      i = ((pr.info ??= {})[phase] ??= {}),
      g = { sk: i.sk, via: i.via },
      d = today(),
      oid = po,
      ph = phase;
    i.sk = d;
    i.via = 'post';
    return makePdf(protPdf, async (b, name) => {
      tick('i' + ph, pr);
      save();
      const ok = await parkSpara(new File([b], name, { type: 'application/pdf' }), {
        oid,
        onr: get(oid)?.nr || '',
        ph,
        sk: d,
        via: 'post',
        till: [],
      });
      if (tab === 'besikt') render();
      return ` Skickat till ägaren är ifyllt med ${d} och Skickat via med post.${ok ? ' Protokollet är sparat i appen.' : ''} Skriv ut det och skicka det med post.`;
    }).then(klar => {
      if (!klar) {
        for (const x in g) g[x] === undefined ? delete i[x] : (i[x] = g[x]);
        if (tab === 'besikt') render();
      }
    });
  },
  async protmail() {
    const o = get(po),
      till = pmTill(o);
    if (!till.length) {
      toast('Fyll i ägarens e-post först. Har ägaren ingen e-post? Välj Skapa protokoll för post.');
      return $('#pe').focus();
    }
    if (protFel() || busy) return;
    busy = true;
    toast('Skapar protokollet …');
    const i = ((prot().info ??= {})[phase] ??= {}),
      g = { sk: i.sk, via: i.via },
      d = today(),
      n = tfBest(phase),
      s = avsV(),
      via = konBara(o) ? VIAK : 'e-post';
    try {
      i.sk = d;
      i.via = via;
      const [pdf, name] = await protPdf();
      pm = {
        s: S.id,
        id: po,
        ph: phase,
        d,
        via,
        till,
        fil: new File([pdf.output('blob')], name, { type: 'application/pdf' }),
        amne: `Protokoll ${tfNamn(phase).toLowerCase()} ${[o.fast, o.adr].filter(Boolean).join(', ')} (${refN(o)})`,
        text: `Hej!\n\nHär kommer protokollet från ${n} av ${[o.adr, o.fast && 'fastighet ' + o.fast].filter(Boolean).join(', ')}. Protokollet finns i den bifogade PDF-filen.${s.ul ? `\n\nHar du frågor om besiktningen? Kontakta uppdragsledare ${s.ul}${s.epost || s.tel ? ' via ' + ulK(s) : ''}.` : ''}`,
      };
      $('#toast').hidden = true;
    } catch (e) {
      console.error(e);
      toast('Protokollet kunde inte skapas. Spara projektfilen och skicka den till Rasmus.');
    } finally {
      for (const x in g) g[x] === undefined ? delete i[x] : (i[x] = g[x]);
      busy = false;
    }
    if (pm?.id === po) {
      render();
      $('#pm').scrollIntoView({ block: 'nearest' });
    }
  },
  pmdela() {
    const p = pm;
    kopiera(p.till.join(', '));
    navigator.share({ files: [p.fil], title: p.amne, text: p.text }).then(
      () => pm === p && pmKlar('Protokollet är delat.'),
      e => {
        if (e.name !== 'AbortError') {
          console.error(e);
          toast('Delningen fungerade inte. Välj Spara PDF och öppna mejl.');
        }
      },
    );
  },
  async pmfil() {
    const p = pm;
    try {
      await saveFile(p.fil.name, p.fil);
    } catch (x) {
      console.error(x);
      toast('PDF-filen sparades inte. Försök igen och godkänn nedladdningen.');
      return;
    }
    const a = document.createElement('a');
    a.href = mailto(p.till, p.amne, p.text);
    a.click();
    pmKlar('Bifoga PDF-filen i mejlet och skicka.');
  },
  pmx() {
    pm = null;
    render();
  },
  async pzip() {
    if (busy || !parkiv.length) return;
    busy = true;
    try {
      const F = [],
        sedda = new Set();
      for (const m of [...parkiv].sort((a, b) => a.tid.localeCompare(b.tid))) {
        const d = new Uint8Array(await las(o => o.get('pdf:' + S.id + ':' + m.id)));
        let n = m.namn.replace(/\.pdf$/, ''),
          k = 1;
        while (sedda.has(n + (k > 1 ? '_' + k : ''))) k++;
        n += (k > 1 ? '_' + k : '') + '.pdf';
        sedda.add(n.replace(/\.pdf$/, ''));
        F.push({ n, d, m: 0, c: crc(d), u: d.length });
      }
      const b = new Blob([zip(F)], { type: 'application/zip' });
      await saveFile(fname(S.projekt.nr, 'Protokoll', ymd()) + '.zip', b);
      toast(`Zip-filen är klar: ${F.length} protokoll, ${mb(b.size)}.`);
    } catch (e) {
      console.error(e);
      toast('Zip-filen kunde inte skapas. Försök igen.');
    } finally {
      busy = false;
    }
  },
  prot() {
    po = sel;
    tab = 'besikt';
    render();
    scrollTo(0, 0);
  },
  room(del) {
    const r = { id: uid(), namn: 'Nytt rum', c: {}, anm: '', ...(del ? { del } : {}) };
    prot().rooms.push(r);
    tick(r.id);
    save();
    render();
    $('#rn-' + r.id).select();
  },
  delny() {
    const x = { id: uid(), namn: 'Nytt delobjekt', datum: '', sign: '' };
    (prot().delar ??= []).push(x);
    tick(x.id);
    save();
    render();
    $('#dl-' + x.id).select();
  },
  async ospara() {
    const o = get(po),
      p = S.prot[po];
    if (!p || !(p.fas.length || p.rooms.length || p.info)) {
      toast('Objektet har inget besiktat än.');
      return;
    }
    const f = {
      v: 2,
      objfil: 1,
      pid: S.id,
      projekt: { nr: S.projekt.nr, namn: S.projekt.namn },
      oid: o.id,
      obj: { nr: o.nr, adr: o.adr },
      tid: new Date().toISOString(),
      ag: o.ag || null,
      rumsb: S.rumsb || [],
      prot: p,
    };
    try {
      const b = new Blob([JSON.stringify(f)], { type: 'application/json' });
      await saveFile(
        fname([S.projekt.nr, o.nr].filter(Boolean).join('-'), 'Objekt', ymd(), kl(new Date()).replace(':', '')) +
          '.json',
        b,
      );
      toast(`Objektfilen är klar, ${mb(b.size)}. Skicka den till den som skickar protokollet.`);
    } catch (e) {
      console.error(e);
      toast('Objektfilen sparades inte. Försök igen.');
    }
  },
  mija() {
    const { o, ut, ag, rb } = miData();
    keep();
    S.prot[o.id] = ut;
    if (ag.length) o.ag = { ...agv(o), ...Object.fromEntries(ag) };
    if (rb.length) S.rumsb = [...rumsb(), ...rb.map(e => ({ s: e.s, b: e.b }))];
    mi = null;
    save();
    render();
    toast('Objektfilen är ihopslagen.', true);
  },
  minej() {
    mi = null;
    render();
  },
  issue() {
    keep();
    const n = (S.versions.at(-1)?.n || 0) + 1;
    const lg = [
      ...diff().map(([o, c]) => `Objekt ${o.nr}: ${c.join('. ')}.${S.orsak?.[o.id] ? ' Orsak: ' + S.orsak[o.id] : ''}`),
      ...radCh(),
    ];
    S.versions.push({
      n,
      date: today(),
      rad: { ...rad() },
      logg: lg,
      objs: S.objs.map(({ ag, av, ...o }) => ({ ...o, foto: null })),
    });
    S.orsak = {};
    save();
    render();
    toast(`Version ${n} är låst.`, true);
  },
};
$('#app').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.a) return A[d.a]();
  if (d.wt) {
    rap().typ = d.wt;
    save();
    return render();
  }
  if (d.wr) {
    keep();
    delete rap().txt[d.wr];
    save();
    render();
    return toast('Mallens text är tillbaka.', true);
  }
  if (d.wn) {
    const e = { id: uid(), g: d.wn, t: '', text: '', rv: '' };
    rap().egna.push(e);
    save();
    render();
    return $(`[data-we="${e.id}:t"]`).focus();
  }
  if (d.wd) {
    keep();
    const T = rap();
    T.egna = T.egna.filter(e => e.id !== d.wd);
    delete T.kont[d.wd];
    save();
    render();
    return toast('Stycket är borttaget.', true);
  }
  if (d.wkn) {
    const T = rap();
    (T.kont[d.wkn] ??= []).push({ namn: '', person: '', roll: '', tel: '', epost: '' });
    save();
    render();
    return $(`[data-wk="${d.wkn}:${T.kont[d.wkn].length - 1}:namn"]`).focus();
  }
  if (d.wkd) {
    keep();
    const [id, i] = d.wkd.split(':');
    rap().kont[id].splice(+i, 1);
    save();
    render();
    return toast('Kontakten är borttagen.', true);
  }
  if (d.ag) {
    agO = agO === d.ag ? null : d.ag;
    render();
    $('#g-fn')?.focus({ preventScroll: true });
    return;
  }
  if (d.ml) return oppnaMejl(d.ml);
  if (d.xn) {
    const o = get(d.xn);
    o.ag = agv(o);
    o.ag.fler = [...o.ag.fler, { namn: '', gata: '', pnr: '', ort: '', epost: '' }];
    save();
    render();
    $(`#x-${o.ag.fler.length - 1}-namn`).focus({ preventScroll: true });
    return;
  }
  if (d.xd) {
    const [id, i] = d.xd.split(':'),
      o = get(id);
    keep();
    o.ag = { ...o.ag, fler: o.ag.fler.filter((_, j) => j !== +i) };
    save();
    render();
    return toast('Adressen är borttagen.', true);
  }
  if (d.kn) {
    const o = get(d.kn);
    o.ag = { ...agv(o), kon: { ...KON0 } };
    save();
    render();
    return $('#kon-namn').focus({ preventScroll: true });
  }
  if (d.kd) {
    const o = get(d.kd);
    keep();
    o.ag = { ...o.ag, kon: null };
    save();
    render();
    return toast('Kontaktpersonen är borttagen.', true);
  }
  if (d.op) return oppna(d.op);
  if (d.oo) return oppna(...d.oo.split(':'));
  if (d.ark) return flytta(d.ark, true);
  if (d.akt) return flytta(d.akt, false);
  if (d.hu) return hamtaU(d.hu);
  if (d.hb) return hamtaB(d.hb);
  if (d.o) return pick(d.o);
  if (d.p) {
    phase = +d.p;
    return render();
  }
  if (d.f) {
    const f = prot().fas.find(x => x.id === d.f);
    return openEd('Fasad ' + (prot().fas.indexOf(f) + 1), f.marks, f.h, pic(f), 0, f.id);
  }
  if (d.c) {
    const [r, k] = d.c.split(':'),
      R = prot().rooms.find(x => x.id === r);
    R.c[k] ??= [];
    return openEd(R.namn + ', ' + SIDES.find(s => s[0] === k)[1].toLowerCase(), R.c[k], CH, '', 1, r);
  }
  if (d.df) {
    keep();
    const p = prot();
    p.fas = p.fas.filter(f => f.id !== d.df);
    bortT(d.df);
    save();
    render();
    return toast('Fasaden är borttagen.', true);
  }
  if (d.ebn) {
    rumsb().push({ s: '', b: '' });
    save();
    render();
    $('#ebd').open = true;
    return $(`[data-eb="${rumsb().length - 1}:s"]`).focus();
  }
  if (d.ebd) {
    keep();
    rumsb().splice(+d.ebd, 1);
    save();
    render();
    $('#ebd').open = true;
    return toast('Beteckningen är borttagen.', true);
  }
  if (d.ps) return parkOpp(d.ps);
  if (d.pq) return parkBort(d.pq);
  if (d.rd) return A.room(d.rd);
  if (d.dd) {
    keep();
    const p = prot(),
      x = delar().find(z => z.id === d.dd);
    p.rooms = p.rooms.filter(r => {
      if (r.del !== d.dd) return true;
      bortT(r.id);
      return false;
    });
    p.delar = delar().filter(z => z !== x);
    bortT(d.dd);
    save();
    render();
    return toast(`${x.namn || 'Delobjektet'} och dess rum är borttagna.`, true);
  }
  if (d.dr) {
    keep();
    const p = prot();
    p.rooms = p.rooms.filter(r => r.id !== d.dr);
    bortT(d.dr);
    save();
    render();
    toast('Rummet är borttaget.', true);
  }
};
$('#app').oninput = e => {
  const t = e.target,
    d = t.dataset;
  $('#toast').hidden = true;
  if (t.id === 'sok') {
    sok = t.value;
    $('#hl').innerHTML = hl();
    return;
  }
  if (t.id === 'forhs') {
    forh = t.value;
    $('#forh').innerHTML = forhI();
    return $('#forhs').focus();
  }
  if (t.id === 'avalla') {
    avAlla = t.checked;
    return render();
  }
  if (t.id === 'avsort') {
    avSort = t.value;
    return render();
  }
  if (t.id === 'avsam') {
    for (const o of avL()) t.checked ? vald.add(o.id) : vald.delete(o.id);
    return render();
  }
  if (d.va) {
    t.checked ? vald.add(d.va) : vald.delete(d.va);
    $('#avsam').checked = avL().every(o => vald.has(o.id));
    return;
  }
  if (d.fy) {
    fy.o = true;
    if (d.fy === 'a') {
      S.avs = { ...S.avs, antal: t.value };
      save();
      $('#avsf').innerHTML = manF();
      return avUpp();
    }
    fy[d.fy] = t.value;
    return;
  }
  if (d.v) {
    const [id, f] = d.v.split(':'),
      o = get(id),
      a = ((o.av ??= {})[phase] ??= {});
    a[f] = t.value;
    if (f === 'nar') {
      a.sk = t.value ? tidS(a) : '';
      a.skm = t.value ? manT(o) : '';
    }
    if (f === 'via') $('#vi-' + id).innerHTML = viC(o);
    save();
    return avUpp();
  }
  if (d.g) {
    const [id, f] = d.g.split(':'),
      o = get(id);
    o.ag = { ...agv(o), [f]: t.type === 'checkbox' ? t.checked : t.value };
    save();
    if (f === 'samma') {
      render();
      return $('#g-samma').focus({ preventScroll: true });
    }
    $('#an-' + id).innerHTML = agC(o);
    $('#vi-' + id).innerHTML = viC(o);
    return avUpp();
  }
  if (d.x) {
    const [id, i, f] = d.x.split(':'),
      o = get(id);
    o.ag.fler[i][f] = t.value;
    save();
    $('#vi-' + id).innerHTML = viC(o);
    return avUpp();
  }
  if (d.kf) {
    const [id, f] = d.kf.split(':'),
      o = get(id);
    o.ag = { ...agv(o), kon: { ...konv(o), [f]: t.type === 'checkbox' ? t.checked : t.value } };
    save();
    $('#an-' + id).innerHTML = agC(o);
    $('#vi-' + id).innerHTML = viC(o);
    return avUpp();
  }
  if (d.b) {
    S.avs = { ...S.avs, [d.b]: t.value };
    save();
    if (!(parseInt(S.avs.antal) > 0)) $('[data-fy=a]').value = antM();
    return avUpp();
  }
  if (d.wa) {
    if (t.checked) delete rap().av[d.wa];
    else rap().av[d.wa] = true;
    save();
    return render();
  }
  if (d.wx) {
    const e = raEgen(d.wx);
    if (e) e.text = t.value;
    else rap().txt[d.wx] = t.value;
    $('#ex-' + d.wx).hidden = !EXEMPEL.test(t.value);
    return save();
  }
  if (d.we) {
    const [id, f] = d.we.split(':');
    raEgen(id)[f] = t.value;
    return save();
  }
  if (d.wk) {
    const [id, i, f] = d.wk.split(':');
    rap().kont[id][i][f] = t.value;
    return save();
  }
  if (d.wp) {
    rap().pk[d.wp] = t.value;
    return save();
  }
  if (d.wb) {
    S.avs = { ...S.avs, [d.wb]: t.value };
    return save();
  }
  if (d.bt) {
    S.brev = { ...S.brev, [phase]: t.value };
    save();
    return avUpp();
  }
  if (t.id === 'tsok') {
    const l = sokO(andra(), t.value);
    $('#tres').innerHTML =
      l.slice(0, 8).map(trad).join('') ||
      (nm(t.value) ? '<p class="mut" style="margin-top:8px">Inga objekt matchar sökningen.</p>' : '');
    return;
  }
  if (d.pe) {
    const o = get(d.pe);
    o.ag = { ...agv(o), epost: t.value };
    $('#pe-t').innerHTML = peT(o);
    return save();
  }
  if (d.koll) {
    prot().koll = t.checked;
    $('#kvar').innerHTML = kvar();
    save();
  }
  if (d.k) {
    const o = get(sel);
    o[d.k] = t.type === 'checkbox' ? t.checked : d.k === 'nr' ? t.value.trim() : t.value;
    const open = $('#res details').open;
    $('#res').innerHTML = resHtml(o);
    $('#res details').open = open;
    $('#warns').innerHTML = warns(o);
    $('#onr').textContent = o.nr;
    if ((d.k === 'nr' || d.k === 'mat') && $('#orad')) $('#orad').outerHTML = objRad(o);
    if (d.k === 'fast' || d.k === 'adr') $('#tid').innerHTML = tidB(o);
    drawMap();
    save();
  }
  if (d.i) {
    const p = prot();
    tick('i' + phase);
    ((p.info ??= {})[phase] ??= {})[d.i] =
      t.type === 'checkbox' ? t.checked : d.i === 'sign' ? t.value.toUpperCase() : t.value;
    $('#ph').innerHTML = phHtml();
    $('#kvar').innerHTML = kvar();
    save();
  }
  if (d.z) {
    zones[d.z] = t.checked;
    drawMap();
  }
  if (d.r && +t.value > 0) {
    S.rad = { ...rad(), [d.r]: Math.min(500, +t.value) };
    risk().ok = null;
    $('#rst').innerHTML = rst();
    drawMap();
    save();
  }
  if (d.q) {
    risk()[d.q] = t.value;
    risk().ok = null;
    save();
    if (d.q === 'mot') $('#rst').innerHTML = rst();
    else {
      render();
      $('#q-' + d.q).focus();
    }
  }
  if (d.e) {
    const m = logg().find(x => x.id === 'detta');
    if (d.e === 'upp') m.upp = t.checked;
    else if (+t.value > 0) m.eft[d.e] = Math.min(500, +t.value);
    else delete m.eft[d.e];
    save();
  }
  if (d.ors) {
    (S.orsak ??= {})[d.ors] = t.value;
    save();
  }
  if (d.pj) {
    S.projekt[d.pj] = t.value;
    $('#proj').textContent = title();
    if ($('#avp')) avUpp();
    else if ($('#ph')) {
      $('#ph').innerHTML = phHtml();
      $('#kvar').innerHTML = kvar();
    } else pjOpen = true;
    save();
  }
  if (d.rb) {
    const R = prot().rooms.find(r => r.id === d.rb),
      gam = rumB(R.bet);
    tick(R.id);
    R.bet = t.value;
    if (!R.namn.trim() || R.namn === 'Nytt rum' || R.namn === gam) R.namn = rumB(t.value) || R.namn;
    $('#rn-' + R.id).value = R.namn;
    return save();
  }
  if (d.eb) {
    const [i, f] = d.eb.split(':'),
      e = rumsb()[i];
    if (f === 's') {
      const v = rsym(t.value);
      if (v !== t.value) t.value = v;
      e.s = v;
    } else e.b = t.value;
    rumsb().forEach((x, j) => {
      const q = $('#ebf-' + j);
      if (q) q.textContent = ebFel(x, j);
    });
    return save();
  }
  if (d.dl) {
    const [id, f] = d.dl.split(':'),
      x = delar().find(z => z.id === id);
    x[f] = f === 'sign' ? t.value.toUpperCase() : t.value;
    tick(id);
    if (f === 'namn') {
      const b = $(`[data-rd="${id}"]`);
      if (b) b.textContent = 'Lägg till rum i ' + (t.value || 'delobjektet');
    }
    return save();
  }
  if (d.rn) {
    prot().rooms.find(r => r.id === d.rn).namn = t.value;
    tick(d.rn);
    save();
  }
  if (d.ra) {
    prot().rooms.find(r => r.id === d.ra).anm = t.value;
    tick(d.ra);
    save();
  }
};
$('#app').onchange = async e => {
  const t = e.target;
  if (t.id === 'pobj') {
    po = t.value;
    return render();
  }
  if (t.dataset.fsk) {
    const p = prot(),
      f = p.fas.find(x => x.id === t.dataset.fsk),
      v = +t.value;
    if (!f) return;
    const org = f.orig || f.src;
    if (!v) {
      f.src = org;
      delete f.orig;
      delete f.sk;
    } else {
      toast('Gör skiss av fotot …');
      const s = await skiss(org, v);
      if (!s) return render();
      Object.assign(f, { src: s, orig: org, sk: v });
      toast(v === 2 ? 'Fasaden visas som skiss.' : 'Fasaden visas som lätt skiss.');
    }
    tick(f.id, p);
    save();
    return render();
  }
  if (t.type !== 'file' || !t.files.length) return;
  if (t.id === 'pfi' || t.id === 'ofi') {
    const f = t.files[0];
    t.value = '';
    return lasIn(await f.text());
  }
  const id = sel,
    pid = po,
    fs = [...t.files];
  if (t.id === 'f-foto') {
    const p = await photo(fs[0]);
    const o = get(id);
    if (p && o) {
      Object.assign(o, { foto: p.src, fkb: p.kb });
      if (o.fran) o.fran = { ...o.fran, foto: false };
    }
  }
  if (t.id === 'bgf') {
    const p = await photo(fs[0]);
    if (p) {
      keep();
      S.bg = { src: p.src, h: p.h, m: null };
      S.work = { sch: [], ber: [] };
      sel = null;
      pts = [];
      mode = 'skala';
      toast(
        S.objs.length
          ? 'Din kartbild visas. Ange skalan och flytta sedan objekten.'
          : 'Din kartbild visas. Ange skalan.',
        true,
      );
    }
  }
  if (t.id === 'ffas') {
    toast('Gör skiss av fotot …');
    let n = 0;
    for (const f of fs) {
      const p = await photo(f);
      if (p) {
        const q = (S.prot[pid] ??= { fas: [], rooms: [] }),
          id = uid(),
          s = await skiss(p.src, 3);
        q.fas.push(s ? { id, src: s, orig: p.src, sk: 3, h: p.h, marks: [] } : { id, src: p.src, h: p.h, marks: [] });
        tick(id, q);
        if (s) n++;
      }
    }
    if (n)
      toast(
        `${n > 1 ? n + ' fasadfoton är omgjorda' : 'Fasadfotot är omgjort'} till lätt skiss. Under bilden kan du välja Skiss eller Foto.`,
      );
  }
  save();
  render();
};
