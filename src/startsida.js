/* startsida */
const dag = s => (s ? new Date(s).toLocaleDateString('sv-SE') : '');
const besT = m => {
  const n = !m.ark && m.plan?.find(d => d >= today());
  return besA(m) + (n ? `<br>Nästa ${esc(n)}` : '');
};
const besA = m =>
  !m.bes[0]
    ? 'Inga planerade'
    : ['FB', 'MB', 'EB']
        .map((t, i) => (i === 1 && !m.bes[2] ? '' : `${t} ${m.bes[i + 1]} av ${m.bes[0]}`))
        .filter(Boolean)
        .join('<br>');
const raT = m =>
  m.ver
    ? m.ch
      ? `<span class="red">Ändrad efter version ${m.ver.n}</span>`
      : `Version ${m.ver.n} låst ${m.ver.date}`
    : 'Utkast' + (m.mis ? `<br><small class="red">${m.mis} objekt saknar uppgifter</small>` : '');
const ptab = (l, ark) => {
  const H = ['Projekt', 'Beställare', 'Objekt', 'Riskanalys', 'Besiktningar', ark ? 'Arkiverat' : 'Senast ändrat', ''];
  return `<div class="scroll"><table class="stack"><thead><tr>${H.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${l.map(m => `<tr>${[`<button class="lank" data-op="${m.id}">${esc(ptit(m) === 'Nytt projekt' ? 'Projekt utan namn' : ptit(m))}</button>`, esc(m.best), m.n, raT(m), besT(m), ark ? m.ark : dag(m.andr) + (!mem && osaker(m) ? '<br><small class="red">Inte sparat i fil</small>' : ''), ark ? `<button data-akt="${m.id}">Flytta till aktiva</button>` : `<button data-ark="${m.id}">Arkivera</button>`].map((v, i) => `<td data-l="${H[i]}"><span>${v}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};
const hl = () => {
  const q = nm(sok),
    w = q.split(' ').filter(Boolean),
    f = M.filter(m => w.every(v => nm([m.nr, m.namn, m.best].join(' ')).includes(v))).sort((a, b) =>
      (b.andr || '').localeCompare(a.andr || ''),
    ),
    a = f.filter(m => !m.ark),
    b = f.filter(m => m.ark),
    o = sokO(andra(), sok),
    ing = t => `<p class="mut" style="margin-top:8px">${t}</p>`;
  return `${
    q
      ? `<h2>Objekt</h2>${
          o.length
            ? `<ul class="list">${o
                .slice(0, 30)
                .map(
                  x =>
                    `<li><button data-oo="${x.m.id}:${x.id}"><b class="num">${esc(x.nr)}</b><span>${esc([x.fast, x.adr].filter(Boolean).join(', '))}<br><small>${esc(ptit(x.m))}${x.m.ark ? ', arkiverat' : ''}</small></span><small class="r">${bTxt(x)}</small></button></li>`,
                )
                .join(
                  '',
                )}</ul>${o.length > 30 ? ing('Visar 30 av ' + o.length + ' objekt. Skriv mer för att begränsa.') : ''}`
            : ing('Inga objekt matchar sökningen.')
        }`
      : ''
  }
<h2>Aktiva projekt</h2>${a.length ? ptab(a, 0) : ing(q ? 'Inga aktiva projekt matchar sökningen.' : 'Inga aktiva projekt. Välj Nytt projekt eller öppna en projektfil.')}
<h2>Arkiv</h2>${b.length ? ptab(b, 1) : ing(q ? 'Inga arkiverade projekt matchar sökningen.' : 'Här hamnar avslutade projekt. Deras objekt och besiktningar går att hämta i nya projekt.')}`;
};
const hemTip = () =>
  WEB && IOS && !navigator.standalone && !tipBort
    ? `<div class="box" style="margin:0 0 18px"><h3>Lägg appen på hemskärmen innan du börjar</h3><ol style="margin:6px 0 8px;padding-left:22px"><li>Tryck på Dela i Safari. Ibland ligger Dela under menyn med tre punkter.</li><li>Välj Lägg till på hemskärmen.</li><li>Öppna appen från hemskärmen och arbeta bara där.</li></ol><p style="margin:0 0 12px">Safari och appen på hemskärmen sparar projekten var för sig. Det du skapar här i Safari syns inte i appen. I appen rensas projekten inte bort när den inte har använts på ett tag.</p><button data-a="tipbort">Stäng</button></div>`
    : '';
const vHem =
  () => `${hemTip()}${inn ? `<div class="box" style="margin:0 0 18px"><h3>${esc(ptit(inn.s))} finns redan</h3><p style="margin:6px 0 12px">Projektet här ändrades ${dag(inn.m.andr)} och har ${inn.m.n} objekt. Filen ${inn.d ? 'ändrades ' + dag(inn.d) + ' och ' : ''}har ${inn.s.objs.length} objekt.</p><div class="row"><button class="pri" data-a="inja">Ersätt med filen</button><button data-a="inkop">Behåll båda</button><button data-a="innej">Avbryt</button></div></div>` : ''}<div class="row sp" style="align-items:end"><label class="fld sok">Sök projekt, fastighet eller adress<input type="search" id="sok" value="${esc(sok)}" autocomplete="off"></label><div class="row"><button class="pri" data-a="nytt">Nytt projekt</button><label class="file">Öppna projektfil<input type="file" id="pfi" accept=".json,.txt,application/json,text/plain"></label></div></div>
<div id="hl">${hl()}</div>
${M.length ? `<div class="box" style="margin-top:30px"><h3>Säkerhetskopia</h3><p style="margin:6px 0 12px">Projekten och arkivet finns bara i den här webbläsaren på den här enheten. Rensas webbläsaren försvinner de. Spara därför en kopia i er vanliga projektmapp. ${kopiaD ? 'Senaste kopian gjordes ' + kopiaD + '.' : '<span class="red">Ingen kopia är sparad.</span>'}</p><button data-a="kopia">Spara alla projekt</button></div>` : ''}`;
// arkiverade projekt går att läsa och skapa PDF från, men inte ändra
const TILL =
  'pzip ospara bilaga protpdf copy kartbild close z- z+ prot pspara pkop aktiv tabort forh forhx rapport'.split(' ');
const arkB = () =>
  S.ark
    ? `<div class="warn row sp" style="margin:0 0 16px"><span>Arkiverat ${S.ark}. Du kan läsa och skapa PDF, men inte ändra.</span><button data-a="aktiv">Flytta till aktiva</button></div>`
    : '';
const ro = () => {
  const a = $('#app');
  a.classList.toggle('ro', !!S.ark);
  $('#ed').classList.toggle('ro', !!S.ark);
  if (S.ark)
    for (const e of a.querySelectorAll('button,input,select,textarea')) {
      const d = e.dataset;
      if (!(
        e.id === 'pobj' ||
        e.id === 'forhs' ||
        d.ps ||
        d.z ||
        d.o ||
        d.p ||
        d.f ||
        d.c ||
        d.ag ||
        TILL.includes(d.a)
      ))
        e.disabled = true;
    }
};
