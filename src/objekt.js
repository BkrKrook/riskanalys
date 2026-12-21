/* objekt */
const mb = n => (n / 1048576).toFixed(n < 1048576 ? 2 : 1).replace('.', ',') + ' MB';
const besV = o => (o.bes === 'partiell' ? `partiell inom ca ${S.rad?.b ?? START.b} meter` : o.bes),
  besAkt = o => /vändig|partiell/.test(o.bes);
const opt = (k, o) =>
  `<label class="fld">${N[k] || 'Bjälklag'}<select id="f-${k}" data-k="${k}">${o[k] === '' ? '<option value="">Välj</option>' : ''}${L[k].map(v => `<option value="${esc(v)}"${v === o[k] ? ' selected' : ''}>${esc(k === 'bes' ? besV({ bes: v }) : v)}</option>`).join('')}</select></label>`;
const KR = ['und', 'typ', 'fas', 'grk'],
  FY = ['nr', 'fast', 'adr', ...KR, 'stom', 'grl', 'bes'];
const lack = (o, l) => l.filter(k => !o[k]).map(k => N[k].toLowerCase());
const resHtml = o => {
  const c = calc(o),
    f = x => String(x).replace('.', ','),
    t = [
      ['byggnad', c.b],
      ['material', c.m],
    ],
    u = [
      ['känslig del', c.d],
      ['sättning', c.st],
    ].filter(a => a[1] !== 1),
    j = a => a.map(([n, v]) => `${f(v)} (${n})`).join(' × '),
    q = [
      ['Sprängning V10', c.v],
      ['Schakt, pålning', c.s],
      ['Packning', c.p],
    ];
  return `<dl>${q.map(([n, v]) => `<div><dt>${n}</dt><dd>${rnd(v)} <span>mm/s</span></dd></div>`).join('')}</dl><details><summary>Visa uträkningen</summary>${lack(o, KR).length ? `Välj ${lack(o, KR).join(', ')} för att få alla riktvärden.` : `Sprängning: ${c.g[2]} (${esc(o.und)}) × ${j([...t, ...u])}<br>Schakt, pålning: ${c.g[0]} (${esc(o.und)}) × ${j([...t, ['grund', c.k], ...u])}<br>Packning: ${c.g[1]} (${esc(o.und)}) × ${j([...t, ['grund', c.k], ...u])}`}</details>`;
};
const warns = o => {
  const w = [];
  if (!/^\d+(-\d+)?$/.test(o.nr)) w.push('Skriv numret som 12 eller 12-1.');
  else if (S.objs.some(p => p !== o && p.nr === o.nr)) w.push(`Nummer ${o.nr} används redan av ett annat objekt.`);
  if (o.sko === 'murad' && o.prov === 'utförs ej') w.push('Murad skorsten: om rökkanalen används ska den provtryckas.');
  if (o.kan === 'kakelugn' && o.prov === 'utförs ej') w.push('Kakelugnar ska provtryckas.');
  if ((o.sak || 'bedömd') === 'bedömd' && F.und[o.und]?.[2] > 18 && !Number.isNaN(calc(o).v))
    w.push(
      `Undergrunden är bedömd. Visar den sig vara grus eller sand sjunker V10 från ${rnd(calc(o).v)} till ${rnd(calc({ ...o, und: 'grus' }).v)} mm/s.`,
    );
  if (o.satt) w.push('Sättningsskador: sättningskontroll rekommenderas.');
  return w.map(x => `<p class="warn">${esc(x)}</p>`).join('');
};
const MQ = matchMedia('(max-width:900px)'),
  smal = () => MQ.matches;
MQ.addEventListener?.('change', () => {
  if (tab === 'karta' && sel) render();
});
const objRad = o =>
  `<div class="row" id="orad" style="margin-top:10px">${smal() ? '' : `<b>Objekt ${esc(o.nr)}:</b>`}<button data-a="flytta">Flytta objektsnumret</button>${o.mat !== 'utförs ej' ? `<button data-a="matp">Flytta mätpunkt</button>${o.mp ? '<button data-a="matx">Mätpunkt vid numret</button>' : ''}` : ''}</div>`;
const form =
  o => `<section class="sheet" aria-label="Objekt"><div class="row sp"><h2>Objekt <span id="onr">${esc(o.nr)}</span></h2><button data-a="close">Tillbaka</button></div>${smal() ? objRad(o) : ''}
${distTxt(o) ? `<p class="mut">Cirka ${distTxt(o)}</p>` : ''}
<div class="res" id="res">${resHtml(o)}</div><div id="warns">${warns(o)}</div>
<div class="g2"><label class="fld">Nummer<input id="f-nr" data-k="nr" value="${esc(o.nr)}" autocomplete="off"></label><label class="fld">Fastighet<input id="f-fast" data-k="fast" value="${esc(o.fast)}" autocomplete="off"></label></div>
<label class="fld" style="margin-top:10px">Objektsadress<input id="f-adr" data-k="adr" value="${esc(o.adr)}" autocomplete="off"></label>
<div id="tid">${tidB(o)}</div>${o.fran ? `<p class="mut" style="margin-top:8px">Uppgifterna är hämtade från ${franT(o.fran)}.${o.fran.foto ? ' Fotot kommer också därifrån.' : ''}</p>` : ''}
${o.foto ? `<img class="foto" src="${o.foto}" alt="Foto av objekt ${esc(o.nr)}">${o.fkb ? `<p class="mut">Bilden krymptes från ${mb(o.fkb[0])} till ${mb(o.fkb[1])}.</p>` : ''}` : ''}<div class="row" style="margin:12px 0"><label class="file">${o.foto ? 'Byt foto' : 'Lägg till foto'}<input type="file" id="f-foto" accept="image/*"></label>${o.foto ? '<button data-a="nofoto">Ta bort foto</button>' : ''}</div>
<div class="g2">${['und', 'sak', 'typ', 'fas', 'stom', 'bjk', 'grl', 'grk', 'sko', 'kan'].map(k => opt(k, o)).join('')}</div>
<label class="chk"><input type="checkbox" id="f-satt" data-k="satt"${o.satt ? ' checked' : ''}>Befintliga sättningsskador (faktor 0,8)</label>
<h3 style="margin:14px 0 8px">Åtgärder</h3><div class="g2">${['bes', 'prov', 'mat'].map(k => opt(k, o)).join('')}</div>
<label class="fld" style="margin-top:12px">Kommentar<textarea id="f-kom" data-k="kom" rows="3" maxlength="500">${esc(o.kom || '')}</textarea><small class="mut">Skrivs ut på objektets sida i Bilaga 1.</small></label>
<div class="row" style="margin-top:18px"><button class="pri" data-a="prot">Öppna besiktning</button><button data-a="sub">Ny byggnad på fastigheten</button><button data-a="del">Ta bort objekt</button></div></section>`;
let inn = null,
  sok = '';
const pfil = () =>
  `<div class="box" id="pfil"><h3>Projektfil</h3><p class="mut" style="margin:6px 0 12px">Innehåller hela projektet med karta, foton, protokoll och ägaruppgifter. Skicka den till en kollega eller spara den som säkerhetskopia.</p><div class="row"><button data-a="pspara">Spara projektfil</button>${nosave ? '<button data-a="pkop">Kopiera projektet</button>' : ''}</div>${autoB()}</div>`;
const FSA =
  typeof showSaveFilePicker === 'function' &&
  !/iP(ad|hone|od)/.test(navigator.userAgent) &&
  !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const autoB = () =>
  !FSA || mem || S.ark
    ? ''
    : auto?.id === S.id
      ? `<p style="margin:12px 0 8px">${auto.ok ? 'Sparas automatiskt till' : 'Autosparet är pausat för'} <b>${esc(auto.h.name)}</b>.</p><div class="row">${auto.ok ? '' : '<button class="pri" data-a="autofort">Fortsätt autospara</button>'}<button data-a="autostopp">Sluta autospara</button></div>`
      : `<p class="mut" style="margin:12px 0 8px">På datorn kan appen spara projektfilen automatiskt varje gång något ändras.</p><button data-a="autopa">Spara automatiskt till fil</button>`;
const kl = s => new Date(s).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
const sparB = () => {
  if (S.ark || mem || !osaker(S)) return '';
  if (auto?.id === S.id && !auto.ok)
    return `<div class="warn row sp" style="margin:0 0 16px"><span>Autosparet är pausat. Ändringarna sparas inte i filen ${esc(auto.h.name)}.</span><button data-a="autofort">Fortsätt autospara</button></div>`;
  const t = S.osp || S.andr;
  if (Date.now() - Date.parse(t) < 15 * 60000) return '';
  return `<div class="warn row sp" style="margin:0 0 16px"><span>Ändringarna sedan ${dag(t) === today() ? 'kl. ' + kl(t) : dag(t)} finns bara i den här webbläsaren. Spara projektfilen.</span><button data-a="pspara">Spara projektfil</button></div>`;
};
const sparaFil = async s => {
  await flush();
  const t = s.andr;
  try {
    const b = new Blob([JSON.stringify({ ...s, sparad: t })], { type: 'application/json' });
    await saveFile(fname(s.projekt.nr, 'Projekt', ymd()) + '.json', b);
    s.sparad = t;
    await write(s);
    render();
    toast(`Projektfilen är klar, ${mb(b.size)}.${nosave ? ' Kom ingen fil? Välj Kopiera projektet.' : ''}`);
  } catch (e) {
    console.error(e);
    toast('Projektfilen sparades inte. Försök igen.');
  }
};
const autoSkriv = async () => {
  clearTimeout(at);
  at = 0;
  const a = auto,
    s = S;
  if (!a?.ok || a.id !== s.id || s.ark) return;
  await flush();
  const t = s.andr;
  try {
    const w = await a.h.createWritable();
    await w.write(JSON.stringify({ ...s, sparad: t }));
    await w.close();
    s.sparad = t;
    await write(s);
  } catch (e) {
    console.error(e);
    a.ok = false;
    if (S === s) render();
    toast('Autosparet stannade. Välj Fortsätt autospara.');
  }
};
const autoLas = async id => {
  auto = null;
  if (!FSA || mem) return;
  try {
    const h = await las(o => o.get('fil:' + id));
    if (h) auto = { id, h, ok: (await h.queryPermission({ mode: 'readwrite' })) === 'granted' };
  } catch (e) {
    console.error(e);
  }
};
const list = () =>
  `<section><h2>${S.objs.length} objekt</h2><ul class="list">${
    sorted()
      .map(
        o =>
          `<li><button data-o="${o.id}"><b class="num">${esc(o.nr)}</b><span>${esc(o.adr || 'Adress saknas')}<br><small>${esc([o.fast || 'Fastighet saknas', o.und, o.fas].filter(Boolean).join(', '))}</small>${lack(o, KR).length ? '<br><small class="red">Byggnadsuppgifter saknas</small>' : ''}${o.foto ? '' : '<br><small class="red">Foto saknas</small>'}</span><span class="num r">${rnd(calc(o).v)}<br><small>V10</small></span></button></li>`,
      )
      .join('') ||
    `<li class="mut" style="padding:14px 0">${S.bg ? 'Inga objekt än. Välj Nytt objekt och tryck på kartan.' : 'Inga objekt än.'}</li>`
  }</ul>${pfil()}${S.ark ? '' : '<div class="box"><h3>Avsluta projektet</h3><p class="mut" style="margin:6px 0 12px">Projektet flyttas till arkivet. Objekt och besiktningar går att hämta därifrån i nya projekt.</p><button data-a="arkiv">Flytta till arkivet</button></div>'}<details style="margin-top:18px"><summary>Ta bort projektet</summary><p class="mut">Tar bort allt i projektet, även foton och protokoll. Det går inte att hämta från arkivet efteråt.</p><button data-a="tabort" style="margin-top:8px">Ta bort projektet</button></details></section>`;
const HINT = {
  ny: 'Tryck på kartan där objektet ligger.',
  flytta: 'Tryck på den nya platsen.',
  matp: 'Tryck där mätpunkten ska sitta på byggnaden.',
  sch: 'Tryck längs den planerade schakten, punkt för punkt.',
  ber: 'Tryck runt området som ska sprängas, hörn för hörn.',
};
const hint = () =>
  !mode
    ? ''
    : mode === 'skala'
      ? `<div class="hint row sp"><span>${pts.length < 2 ? 'Tryck på skalstockens båda ändar, en i taget.' : 'Hur många meter är det mellan punkterna?'}</span><div class="row">${pts.length === 2 ? '<input id="meter" type="number" min="1" step="any" inputmode="decimal" aria-label="Meter mellan punkterna"><button data-a="setskala">Spara skalan</button>' : ''}<button data-a="cancel">Avbryt</button></div></div>`
      : `<div class="hint row sp"><span>${HINT[mode]}</span><div class="row">${mode === 'sch' || mode === 'ber' ? '<button data-a="pback">Ångra punkt</button><button data-a="klar">Klar</button>' : '<button data-a="cancel">Avbryt</button>'}</div></div>`;
const vKarta = () => {
  const o = get(sel);
  return `<div class="two"><div>${pjBox(!S.projekt.nr || !S.projekt.sign || pjOpen)}${S.bg ? mapBox() : startBox()}</div>${o && !mode ? form(o) : list()}</div>`;
};
const startBox = () =>
  `<section class="box"><h2>Börja med en kartbild</h2><p style="margin:8px 0 14px">Ta en skärmbild av kartan över arbetsområdet. Skalstocken ska synas.</p><div class="row"><label class="file">Välj kartbild<input type="file" id="bgf" accept="image/*"></label></div></section>`;
const mapBox =
  () => `<div class="row"><button class="pri" data-a="ny">Nytt objekt</button><button data-a="rsch">Rita schakt</button><button data-a="rber">Rita bergschakt</button><button data-a="z-" aria-label="Zooma ut">−</button><button data-a="z+" aria-label="Zooma in">+</button></div>
${get(sel) && !mode && !smal() ? objRad(get(sel)) : ''}${hint()}<div class="map${mode ? ' aim' : ''}"></div>
${
  mpu()
    ? `<div class="leg">${Object.entries(ZC)
        .map(
          ([z, [c, , t]]) =>
            `<div><label><input type="checkbox" id="zon-${z}" data-z="${z}"${zones[z] ? ' checked' : ''}><span class="sw" style="border-color:${c}"></span>${t}</label><input type="number" id="rad-${z}" data-r="${z}" min="1" max="500" value="${rad()[z]}" aria-label="${t}, meter"> m</div>`,
        )
        .join('')}</div>`
    : '<p class="warn">Kartbilden saknar skala. Ange den för att få zoner och avstånd i meter.</p>'
}
<p class="mut" style="margin:6px 0 12px">Röd ring med kryss visar var vibrationer ska mätas.${S.bg?.m ? ` Kartan är cirka ${Math.round(S.bg.m * 1000)} m bred.` : ''}</p>
<div class="row"><button data-a="kartbild">Spara kartan som bild</button><label class="file">Egen kartbild<input type="file" id="bgf" accept="image/*"></label><button data-a="skala">Ange skala</button><button data-a="rensa">Rensa ritade arbeten</button></div>${mpu() ? vRisk() : ''}`;
