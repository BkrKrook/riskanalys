// stycken under 4.1 och 4.2: id, rubrik i mallen, grupp, kan ha kontakter
const RA = [
  ['satt', 'Sättning i byggnad', 'ovan'],
  ['kak', 'Kakelugnar och/eller stuckatur', 'ovan'],
  ['betong', 'Nygjuten betong', 'ovan'],
  ['utr', 'Vibrationskänslig utrustning', 'ovan'],
  ['trafo', 'Transformatorstation/teknikhus', 'ovan'],
  ['vib', 'Vibrationskänslig verksamhet', 'ovan', 1],
  ['stor', 'Störningskänslig verksamhet', 'ovan', 1],
  ['va', 'VA-ledningar', 'under'],
  ['fjv', 'Fjärrvärme/fjärrkyla', 'under'],
  ['el', 'El-, tele- och optoledningar', 'under'],
  ['brunn', 'Energi- och vattenbrunnar', 'under'],
];
const KF = [
    ['namn', 'Verksamhet'],
    ['person', 'Kontaktperson'],
    ['roll', 'Roll'],
    ['tel', 'Telefon'],
    ['epost', 'E-post'],
  ],
  PK = [
    ['pkNamn', 'Projektbeställare'],
    ['pkEpost', 'Projektbeställarens e-post'],
    ['pkTel', 'Projektbeställarens telefon'],
  ];
const rap = () => (S.rap ??= { typ: '', av: {}, txt: {}, kont: {}, egna: [], pk: {} });
const raTyp = () => rap().typ || (risk().omf === 'inget bergarbete' ? 'pa' : 'sp');
const INGEN = {
  vib: 'Ingen vibrationskänslig verksamhet påträffades vid inventeringstillfället.',
  stor: 'Ingen störningskänslig verksamhet påträffades vid inventeringstillfället.',
};
const raMall = id => (MALL[raTyp()].find(s => s[1] === RA.find(x => x[0] === id)[1])?.[3] || []).join('\n\n'),
  raDef = id => INGEN[id] ?? raMall(id);
const raTxt = id => rap().txt[id] ?? raDef(id),
  raEgen = id => rap().egna.find(e => e.id === id);
const raKont = id =>
  `${(rap().kont[id] || []).map((c, i) => `<div class="box"><div class="inf">${KF.map(([k, t]) => fa(t, `data-wk="${id}:${i}:${k}"`, c[k])).join('')}</div><button data-wkd="${id}:${i}" style="margin-top:8px">Ta bort kontakten</button></div>`).join('')}<button data-wkn="${id}" style="margin-top:10px">Lägg till kontakt</button>`;
// textrutan blir så hög som texten. Mallens exempel (Företag XX, Förskolan Eken) får en varning
const rader = t =>
    Math.min(
      14,
      Math.max(
        3,
        String(t)
          .split('\n')
          .reduce((n, l) => n + Math.ceil((l.length + 1) / 70), 0),
      ),
    ),
  EXEMPEL = /Förskolan Eken|Företag XX|X\.X/;
const raKort = (id, t, e) => {
  const T = rap(),
    on = !T.av[id],
    rv = !e && MALL.anl[t],
    tx = e ? e.text : raTxt(id);
  return `<div class="box"><label class="chk" style="margin:0"><input type="checkbox" data-wa="${id}"${on ? ' checked' : ''}><b>${esc(e ? e.t || 'Eget stycke' : t)}</b></label>${
    on
      ? `
${e ? fa('Rubrik', `data-we="${id}:t"`, e.t) : ''}<label class="fld" style="margin-top:8px">Text<textarea rows="${rader(tx)}" data-wx="${id}" aria-label="Text, ${esc(e ? e.t : t)}">${esc(tx)}</textarea></label><p class="warn" id="ex-${id}"${EXEMPEL.test(tx) ? '' : ' hidden'}>Texten innehåller mallens exempel. Skriv in det som gäller i området, eller kryssa ur stycket.</p>
${INGEN[id] ? `<p class="mut" style="margin-top:6px">Finns en sådan verksamhet? Skriv in den, till exempel: ${esc(raMall(id))} Lägg till kontaktuppgifter nedan.</p>` : ''}${!e && T.txt[id] !== undefined ? `<button data-wr="${id}" style="margin-top:8px">Återställ mallens text</button>` : ''}${rv ? `<p class="mut" style="margin-top:6px">Riktvärden enligt mallen, under ${esc(rv)}.</p>` : ''}
${e ? `<label class="fld" style="margin-top:8px">Riktvärden, om det finns<textarea rows="4" data-we="${id}:rv">${esc(e.rv)}</textarea></label><p class="mut" style="margin-top:6px">Blir ett eget avsnitt under Bestämning av riktvärden. Rader med tabb mellan kolumnerna blir en tabell, till exempel när du klistrar in från Excel.</p>` : ''}
${e || RA.find(x => x[0] === id)[3] ? `<h3 style="margin-top:12px">Kontaktuppgifter</h3><p class="mut">Hamnar under Information och kontaktrutiner, med en hänvisning hit.</p>${raKont(id)}` : ''}${e ? `<div class="row" style="margin-top:12px"><button data-wd="${id}">Ta bort stycket</button></div>` : ''}`
      : ''
  }</div>`;
};
const vRap = () => {
  const T = rap(),
    typ = raTyp(),
    g = gr =>
      RA.filter(x => x[2] === gr)
        .map(x => raKort(x[0], x[1]))
        .join('') +
      T.egna
        .filter(e => e.g === gr)
        .map(e => raKort(e.id, e.t, e))
        .join('') +
      `<button data-wn="${gr}" style="margin-top:12px">Lägg till eget stycke</button>`;
  return `<div class="row sp"><h2>Riskanalysrapport</h2><div class="seg" role="group" aria-label="Mall">${[
    ['sp', 'Sprängning'],
    ['pa', 'Pålning och schakt'],
  ]
    .map(([k, t]) => `<button data-wt="${k}" aria-pressed="${k === typ}">${t}</button>`)
    .join('')}</div></div>
<p style="margin:8px 0 4px">Appen skapar rapporten som Word-fil från Videntes mall för ${typ === 'sp' ? 'sprängning' : 'pålning och schakt'}. Projektets uppgifter, riskavstånden, kartbilden och åtgärdstabellen fylls i. Det som är blåmarkerat i Word-filen fyller du i själv.</p>
<p class="mut">Kryssa ur stycken som inte gäller. Hänvisningar till riktvärden och kontaktuppgifter får rätt punktnummer.</p>
<div style="margin-top:14px">${pjBox(!S.projekt.namn || !S.projekt.best)}</div>
<details><summary>Försättsblad</summary><div class="inf">${PK.map(([k, t]) => fa(t, `data-wp="${k}"`, T.pk[k] || '')).join('')}${AVS.map(([k, t]) => fa(t, `data-wb="${k}"`, avsV()[k])).join('')}</div></details>
<h3 style="margin-top:20px">Byggnader och anläggningar ovan mark</h3>${g('ovan')}
<h3 style="margin-top:26px">Ledningar och anläggningar under mark</h3>${g('under')}
<div class="row" style="margin-top:22px"><button class="pri" data-a="rapport">Skapa rapport (Word)</button></div>`;
};

// Word-xml. X.X och XX blir blåmarkerade som i mallen, så att det syns vad som återstår
// styrtecken från inklistrad text är förbjudna i xml och gör att Word inte kan öppna filen
const xe = s =>
  String(s ?? '')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '')
    .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const wt = s =>
  s
    .split('\n')
    .map(x => `<w:t xml:space="preserve">${xe(x)}</w:t>`)
    .join('<w:br/>');
const wp = (t, b) =>
  `<w:p><w:pPr><w:pStyle w:val="Brdtext"/></w:pPr>${String(t)
    .split(/(X\.X|\bXX+\b)/)
    .map(
      (s, i) =>
        s &&
        `<w:r>${b || i % 2 ? `<w:rPr>${b ? '<w:b/><w:bCs/>' : ''}${i % 2 ? '<w:highlight w:val="cyan"/>' : ''}</w:rPr>` : ''}${wt(s)}</w:r>`,
    )
    .join('')}</w:p>`;
const wh = t =>
  `<w:p><w:pPr><w:pStyle w:val="Rubrik3"/></w:pPr><w:r><w:t xml:space="preserve">${xe(t)}</w:t></w:r></w:p>`;
// andelar: kolumnbredder i förhållande till varandra. Rubrikraden upprepas på varje ny sida
const wtbl = (rows, sz, andel) => {
  const n = Math.max(...rows.map(r => r.length)),
    a = andel || Array(n).fill(1),
    sum = a.reduce((x, y) => x + y, 0),
    W = a.map(x => Math.floor((8504 * x) / sum)),
    rp = `<w:rPr><w:color w:val="auto"/>${sz ? `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>` : ''}</w:rPr>`;
  return `<w:tbl><w:tblPr><w:tblStyle w:val="Listtabell3dekorfrg1"/><w:tblW w:w="0" w:type="auto"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>${W.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.map((r, j) => `<w:tr>${j ? '' : '<w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>'}${Array.from({ length: n }, (_, i) => `<w:tc><w:tcPr><w:tcW w:w="${W[i]}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:pStyle w:val="Brdtext"/><w:shd w:val="clear" w:color="auto" w:fill="auto"/><w:spacing w:after="0"/>${rp}</w:pPr>${r[i] ? `<w:r>${rp}${wt(r[i])}</w:r>` : ''}</w:p></w:tc>`).join('')}</w:tr>`).join('')}</w:tbl><w:p><w:pPr><w:pStyle w:val="Brdtext"/></w:pPr></w:p>`;
};
// tomma rader skiljer stycken, rader med tabb blir tabell
const wtext = t =>
  String(t || '')
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map(b => b.trim())
    .filter(Boolean)
    .map(b => {
      const l = b.split('\n'),
        i = l.findIndex(x => x.includes('\t'));
      if (i < 0) return wp(b);
      const j = i + l.slice(i).findIndex(x => !x.includes('\t')) + 1 || l.length + 1;
      return (
        (i ? wp(l.slice(0, i).join('\n')) : '') +
        wtbl(l.slice(i, j > i ? j - 1 : l.length).map(x => x.split('\t').map(s => s.trim()))) +
        (j > i && j <= l.length ? wp(l.slice(j - 1).join('\n')) : '')
      );
    })
    .join('');
const wkont = c =>
  `<w:p><w:pPr><w:pStyle w:val="Brdtext"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="26"/></w:numPr></w:pPr><w:r><w:rPr><w:b/><w:bCs/></w:rPr>${wt(c.namn || 'Verksamhet')}</w:r>${[
    c.person && 'Kontaktperson: ' + [c.person, c.roll].filter(Boolean).join(', '),
    c.tel && 'Tel: ' + c.tel,
    c.epost && 'e-post: ' + c.epost,
  ]
    .filter(Boolean)
    .map(x => `<w:r><w:br/>${wt(x)}</w:r>`)
    .join('')}</w:p>`;
// fält i mallen skrivs §namn|reserv§. Ifyllt fält tappar sin blå markering
const fyll = (x, V) =>
  x.replace(/<w:r>(?:(?!<w:r>)[\s\S])*?<\/w:r>/g, r => {
    if (!r.includes('§')) return r;
    let f = 0;
    r = r.replace(/§(\w+)\|([^§]*)§/g, (m, k, res) => {
      const v = String(V[k] ?? '').trim();
      if (v) f = 1;
      return v ? xe(v) : res;
    });
    return f ? r.replace('<w:highlight w:val="cyan"/>', '') : r;
  });
const smaa = t => (/^.[a-zåäö]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const raXml = (V, bild) => {
  const T = rap(),
    M = MALL[raTyp()],
    on = id => !T.av[id],
    L = [],
    egna = g => T.egna.filter(e => e.g === g && on(e.id)),
    rvOn = new Set(
      RA.filter(x => on(x[0]))
        .map(x => MALL.anl[x[1]])
        .filter(Boolean),
    ),
    kont = [];
  // [nivå, nyckel, xml(nummer)]: numren räknas först, sedan skrivs texten med rätt hänvisningar
  const ref = (id, rv) =>
    (rv ? wp(`Vibrationsrestriktioner enligt punkt ${N[rv]}.`) : '') +
    ((T.kont[id] || []).length ? wp(`Kontaktuppgifter under punkt ${N.kontakt}.`) : '');
  const anl = e => {
    kont.push(...(T.kont[e.id] || []));
    L.push([3, 'e:' + e.id, () => wh(e.t || 'Eget stycke') + wtext(e.text) + ref(e.id, e.rv.trim() && 'rv:' + e.id)]);
  };
  for (const [l, t, x0, d] of M) {
    const id = RA.find(r => r[1] === t)?.[0],
      x = typeof x0 === 'number' ? MALL.sp[x0][2] : x0;
    if (t === 'Ledningar/anläggningar under mark') egna('ovan').forEach(anl);
    if (l === 1 && t.startsWith('Bestämning av riktv')) egna('under').forEach(anl);
    if (t === 'Säkerhetsgränser vid vibrationspackning')
      for (const e of T.egna.filter(e => on(e.id) && e.rv.trim()))
        L.push([3, 'rv:' + e.id, () => wh('Riktvärden för ' + smaa(e.t || 'eget stycke')) + wtext(e.rv)]);
    if (d) {
      if (on(id)) {
        kont.push(...(T.kont[id] || []));
        L.push([l, t, () => x + wtext(raTxt(id)) + ref(id, MALL.anl[t])]);
      }
      continue;
    }
    if (Object.values(MALL.anl).includes(t) && !rvOn.has(t)) continue;
    L.push([
      l,
      t === 'Information och kontaktrutiner' ? 'kontakt' : t,
      t === 'Information och kontaktrutiner'
        ? () => x.replace('§§KONTAKTER§§', kont.length ? MALL.x.sk + kont.map(wkont).join('') : '')
        : t === 'Översikt inventeringsområde' && bild
          ? () => x.replace(/<w:r>(?:(?!<w:r>)[\s\S])*?>Infoga bild här<\/w:t><\/w:r>/, bild)
          : t === 'Bilaga 1'
            ? () =>
                x +
                wp('Rekommenderade åtgärder enligt nedan tabell:') +
                wtbl([TH, ...rows()], 16, [7, 13, 16, 8, 8, 6, 14, 14, 11])
            : () => x,
    ]);
  }
  const N = {},
    c = [0, 0, 0];
  for (const [l, k] of L) {
    c[l - 1]++;
    c.fill(0, l);
    N[k] = c.slice(0, l).join('.');
  }
  return fyll(MALL.head + L.map(x => x[2]()).join('') + MALL.tail, V);
};
// zip utan bibliotek: mallens delar är redan komprimerade, det nya läggs in okomprimerat
const CRC = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  }),
  crc = b => {
    let c = ~0;
    for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  };
const zip = F => {
  const E = new TextEncoder(),
    ut = [],
    cd = [];
  let o = 0;
  const h = (n, f) => {
    const v = new DataView(new ArrayBuffer(n));
    f(v);
    return new Uint8Array(v.buffer);
  };
  for (const f of F) {
    const nm = E.encode(f.n),
      s = (v, a) => {
        v.setUint16(a, 20, true);
        v.setUint16(a + 2, nm.length > f.n.length ? 2048 : 0, true);
        /* 2048: namnet är UTF-8 */ v.setUint16(a + 4, f.m, true);
        v.setUint16(a + 6, 0, true);
        v.setUint16(a + 8, 23585, true);
        v.setUint32(a + 10, f.c, true);
        v.setUint32(a + 14, f.d.length, true);
        v.setUint32(a + 18, f.u, true);
        v.setUint16(a + 22, nm.length, true);
      };
    ut.push(
      h(30, v => {
        v.setUint32(0, 0x04034b50, true);
        s(v, 4);
      }),
      nm,
      f.d,
    );
    cd.push(
      h(46, v => {
        v.setUint32(0, 0x02014b50, true);
        v.setUint16(4, 20, true);
        s(v, 6);
        v.setUint32(42, o, true);
      }),
      nm,
    );
    o += 30 + nm.length + f.d.length;
  }
  const z = cd.reduce((a, b) => a + b.length, 0);
  return new Blob(
    [
      ...ut,
      ...cd,
      h(22, v => {
        v.setUint32(0, 0x06054b50, true);
        v.setUint16(8, F.length, true);
        v.setUint16(10, F.length, true);
        v.setUint32(12, z, true);
        v.setUint32(16, o, true);
      }),
    ],
    { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  );
};
const raDocx = async () => {
  const T = rap(),
    a = avsV(),
    V = {
      Titel1: S.projekt.namn,
      Kund: S.projekt.best,
      PersonVidentes: a.ul,
      Datum: today(),
      PersonKund: T.pk.pkNamn,
      ...T.pk,
      ulEpost: a.epost,
      ulTel: a.tel,
      best: S.projekt.best,
      namn: S.projekt.namn,
      omr: mpu() ? rad().s : '',
      besk: mpu() ? rad().b : '',
    };
  const F = [],
    E = new TextEncoder(),
    add = (n, d, m = 0, c = crc(d), u = d.length) => F.push({ n, d, m, c, u }),
    txt = (n, s) => add(n, E.encode(s));
  let bild = '',
    jpg = null;
  const c = S.bg ? await mapCanvas() : null;
  if (c) {
    jpg = new Uint8Array(await (await jpegB(c)).arrayBuffer());
    const w = 5400000,
      hh = Math.round((w * c.height) / c.width),
      k = Math.min(1, 7600000 / hh),
      W = Math.round(w * k),
      H = Math.round(hh * k);
    bild = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${W}" cy="${H}"/><wp:docPr id="4711" name="Karta"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="4711" name="karta.jpeg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdKarta"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${W}" cy="${H}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r><w:r><w:br/></w:r>`;
  }
  txt('[Content_Types].xml', MALL.ct);
  for (const p of MALL.skal)
    add(
      p.n,
      Uint8Array.from(atob(p.d), x => x.charCodeAt(0)),
      8,
      p.c,
      p.u,
    );
  txt('word/document.xml', raXml(V, bild));
  txt('word/header4.xml', fyll(MALL.h4, V));
  txt(
    'word/_rels/document.xml.rels',
    MALL.rels.replace(
      '§§BILD§§',
      jpg
        ? '<Relationship Id="rIdKarta" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/karta.jpeg"/>'
        : '',
    ),
  );
  txt(
    'customXml/item5.xml',
    MALL.item5.replace(/§(\w+)\|§/g, (m, k) => xe(V[k])),
  );
  txt(
    'docProps/core.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(['Riskanalys', S.projekt.namn].filter(Boolean).join(' '))}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`,
  );
  if (jpg) add('word/media/karta.jpeg', jpg);
  return zip(F);
};
