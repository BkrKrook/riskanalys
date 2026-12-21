const vBes = () => {
  if (!get(po)) po = sorted()[0]?.id;
  const o = get(po);
  if (!o) return '<h2>Inga objekt att besikta</h2><p>Lägg först till ett objekt på kartan.</p>';
  const p = S.prot[po] || { fas: [], rooms: [] };
  return `${miBox()}<div class="row sp" style="align-items:end"><label class="fld" style="flex:1 1 260px;max-width:460px">Objekt<select id="pobj">${sorted()
    .map(
      x =>
        `<option value="${x.id}"${x.id === po ? ' selected' : ''}>${esc(x.nr)}, ${esc(x.adr || 'adress saknas')}</option>`,
    )
    .join('')}</select></label><div class="seg" role="group" aria-label="Skede">${segs(1)}</div></div>
<div class="ph" id="ph">${phHtml()}</div>
<div style="margin-top:14px">${pjBox(!S.projekt.nr || !S.projekt.sign)}</div>
<div class="inf">${INF.map(([k, t, ty]) => `<label class="fld">${t}${ty === 's' ? `<select id="i-${k}" data-i="${k}"><option></option>${(k === 'via' ? ['e-post', 'post'] : ['in- och utvändig', 'utvändig']).map(v => `<option${v === inf()[k] ? ' selected' : ''}>${v}</option>`).join('')}</select>` : `<input type="${ty}" id="i-${k}" data-i="${k}" value="${esc(inf()[k])}" autocomplete="off"${k === 'sign' ? ` placeholder="${esc(S.projekt.sign)}" maxlength="6" autocapitalize="characters"` : ''}>`}</label>`).join('')}</div>
${planT(o)}<label class="chk"><input type="checkbox" id="i-prov" data-i="prov"${inf().prov ? ' checked' : ''}>Provtryckning utförd</label><label class="chk"><input type="checkbox" id="i-foto" data-i="foto"${fotoOn(phase, p) ? ' checked' : ''}>Foto taget</label>${phase ? '' : `<label class="chk"><input type="checkbox" id="i-vib" data-i="vib"${inf().vib ? ' checked' : ''}>Vibrationsmätning ok</label>`}${phase ? `<label class="chk"><input type="checkbox" id="i-ingen" data-i="ingen"${inf().ingen ? ' checked' : ''}>Ingen förändring sedan förra besiktningen</label>` : '<p class="mut" id="ingen-t" style="margin:4px 0 0">Ingen förändring kryssar du i när du har valt Mellanbesiktning eller Efterbesiktning.</p>'}
<label class="fld" style="margin:6px 0 12px">Anmärkning på försättsbladet<textarea id="i-anm" data-i="anm" maxlength="280" rows="2">${esc(inf().anm)}</textarea></label>
<label class="fld" style="margin:0 0 12px;max-width:460px">Ägarens e-post<input type="email" id="pe" data-pe="${o.id}" value="${esc(agv(o).epost)}" autocomplete="off"><small class="mut" id="pe-t">${peT(o)}</small></label>
<div class="row"><button data-a="start">Sätt datum och tid till nu</button><button class="pri" data-a="protpdf">Skapa protokoll (PDF)</button><button data-a="protmail">Skapa och maila protokoll</button><button data-a="protpost">Skapa protokoll för post</button></div><p class="mut" id="kvar" style="margin-top:8px">${kvar()}</p>${pmBox()}${parkBox()}
${p.fran ? `<div class="box"><h3>Hämtat från en tidigare besiktning</h3><p style="margin:6px 0">Fasader och rum kommer från ${franT(p.fran)}${p.fran.datum ? ', ' + SK[tfBas(p.fran.k)] + ' ' + p.fran.datum : ''}. Alla äldre markeringar är nu svarta, som förbesiktning. Gå igenom dem på plats och sudda det som inte stämmer.</p><label class="chk"><input type="checkbox" id="koll" data-koll="1"${p.koll ? ' checked' : ''}>Markeringarna är kontrollerade på plats</label></div>` : ''}
<div class="row sp" style="margin-top:22px"><h2>Fasader</h2><div class="row"><label class="file">Lägg till foto<input type="file" id="ffas" accept="image/*" multiple></label></div></div>
<div class="fas">${p.fas.map((f, i) => `<figure><button class="pic" data-f="${f.id}" aria-label="Rita på fasad ${i + 1}"><svg viewBox="0 0 1000 ${f.h}">${pic(f)}${f.marks.map(m => mark(m)).join('')}</svg></button><figcaption class="row sp"><span>Fasad ${i + 1}, ${S.ark ? 'tryck på bilden för att förstora' : 'tryck på bilden för att rita'}${f.gam ? `<br><small class="mut">Äldre foto, ${f.gam}</small>` : ''}</span><span class="row"><select data-fsk="${f.id}" aria-label="Bild för fasad ${i + 1}">${SKV.map(([v, n]) => `<option value="${v}"${+v === (f.sk === 1 ? 2 : f.sk || 0) ? ' selected' : ''}>${n}</option>`).join('')}</select><button data-df="${f.id}">Ta bort</button></span></figcaption></figure>`).join('') || '<p class="mut">Inga fasader än.</p>'}</div>
<div class="row sp"><h2>Rum</h2><div class="row"><button data-a="delny">Lägg till delobjekt</button><button data-a="room">${p.delar?.length ? 'Lägg till rum utanför delobjekt' : 'Lägg till rum'}</button></div></div><p class="mut" style="margin-top:6px">Välj rummets beteckning och skriv till exempel Sovrum 2 i namnet om det behövs. Tryck på en ruta för att rita. En nolla enbart i takrutan betyder att hela rummet är utan anmärkning. I flerbostadshus: lägg till ett delobjekt per lägenhet, till exempel Lgh 1001, och ett för allmänna utrymmen.</p>${ebBox()}
${rumUI(p)}${flerBox()}`;
};
