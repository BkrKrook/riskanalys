/* åtgärdstabell */
const TH = [
  'Littra',
  'Fastighet',
  'Objektsadress',
  'Vmax S',
  'Vmax P',
  'V10',
  'Provtryckning',
  'Besiktning',
  'Mätning',
];
const rows = () =>
  sorted().map(o => {
    const c = calc(o);
    return [o.nr, o.fast, o.adr, rnd(c.s), rnd(c.p), rnd(c.v, 0), o.prov, besV(o), o.mat.replace(' mätning', '')];
  });
const rc = i => (i > 2 && i < 6 ? 'r num' : '');
const vTabell = () =>
  !S.objs.length
    ? '<h2>Inga objekt än</h2><p>Lägg först till ett objekt på kartan.</p>'
    : `${(m => (m.length ? `<p class="warn" style="margin-top:0">Uppgifter saknas:<br>${m.map(o => `Objekt ${esc(o.nr)}: ${lack(o, FY).join(', ')}`).join('<br>')}</p>` : ''))(sorted().filter(o => lack(o, FY).length))}<div class="row sp"><h2>Rekommenderade åtgärder</h2><div class="row"><button class="pri" data-a="bilaga">Skapa bilaga 1 (PDF)</button><button data-a="copy">Kopiera tabellen</button></div></div>${(m => (m.length ? `<p class="warn">Foto saknas för objekt ${esc(m.map(o => o.nr).join(', '))}. Lägg till det på objektet så hamnar det på rätt blad i bilagan.</p>` : ''))(sorted().filter(o => !o.foto))}${risk().ok || !mpu() ? '' : '<p class="warn">Riskavstånden är inte fastställda. Det görs under Karta, annars märks kartsidan som utkast.</p>'}<p class="mut" style="margin-top:8px">Tabellen följer objekten. Vmax S gäller schakt och pålning, Vmax P packning och V10 sprängning. Värden i mm/s.</p><div id="cp"></div><div class="scroll"><table class="stack"><thead><tr>${TH.map((h, i) => `<th class="${rc(i)}">${h}</th>`).join('')}</tr></thead><tbody>${rows()
        .map(r => `<tr>${r.map((v, i) => `<td data-l="${TH[i]}" class="${rc(i)}">${esc(v)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></div>`;
const copy = async () => {
  const r = rows(),
    tsv = [TH, ...r].map(x => x.join('\t')).join('\n'),
    h = `<table style="border-collapse:collapse;font-family:Calibri,sans-serif;font-size:10pt"><tr>${TH.map(t => `<th style="background:#36223D;color:#ffffff;border:1px solid #000;padding:4px;text-align:left">${t}</th>`).join('')}</tr>${r.map(x => `<tr>${x.map((v, i) => `<td style="border:1px solid #000;padding:4px;${i ? '' : "mso-number-format:'\\@'"}">${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`;
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/html': new Blob([h], { type: 'text/html' }),
        'text/plain': new Blob([tsv], { type: 'text/plain' }),
      }),
    ]);
    toast('Tabellen är kopierad. Klistra in den i Word eller Excel.');
  } catch {
    try {
      await navigator.clipboard.writeText(tsv);
      toast('Tabellen är kopierad utan formatering.');
    } catch {
      $('#cp').innerHTML =
        '<p class="warn">Webbläsaren tillåter inte kopiering härifrån. Markera och kopiera texten nedan.</p><textarea class="copy" id="cptxt" readonly></textarea>';
      $('#cptxt').value = tsv;
      $('#cptxt').select();
    }
  }
};
