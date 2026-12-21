/* sparade protokoll: varje skickat protokoll sparas i appen exakt som det skickades. Metadata i pdm:<projekt>:<id>, filen i pdf:<projekt>:<id>. Följer inte med i projektfilen, men kan sparas som zip */
let parkiv = [];
const parkLas = async id => {
  parkiv = [];
  if (mem) return;
  try {
    parkiv = await las(o => o.getAll(IDBKeyRange.bound('pdm:' + id + ':', 'pdm:' + id + ':~')));
  } catch (e) {
    console.error(e);
  }
};
const parkSpara = async (fil, meta) => {
  if (mem || !S.id) return false;
  try {
    const id = uid(),
      m = { id, ...meta, namn: fil.name, tid: new Date().toISOString(), kb: fil.size },
      buf = await fil.arrayBuffer(),
      pid = S.id;
    await skriv(o => {
      o.put(m, 'pdm:' + pid + ':' + id);
      o.put(buf, 'pdf:' + pid + ':' + id);
    });
    if (S.id === pid) parkiv.push(m);
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
};
const parkBox = () => {
  const l = parkiv.filter(m => m.oid === po).sort((a, b) => b.tid.localeCompare(a.tid)),
    dela = !!navigator.canShare;
  if (!l.length) return '';
  return `<details class="box" id="park"><summary>Sparade protokoll för objektet (${l.length})</summary><p class="mut" style="margin:6px 0">Här finns protokollen exakt som de skickades. Öppna dem för granskning eller utskrift. De ligger bara på den här enheten, så spara dem som zip ibland.</p><div class="park">${l.map(m => `<div class="row sp"><span>${m.ph == null ? '' : tfNamn(m.ph)}, skickat ${esc(m.sk || '')}${m.via ? ' via ' + esc(m.via) : ''}${m.till?.length ? ' till ' + esc(m.till.join(', ')) : ''}<br><small class="mut">${esc(m.namn)}, sparat ${esc(dag(m.tid))} kl. ${esc(kl(m.tid))}</small></span><span class="row"><button data-ps="${m.id}">${dela ? 'Dela eller skriv ut' : 'Spara PDF'}</button><button data-pq="${m.id}">Ta bort</button></span></div>`).join('')}</div><button data-a="pzip" style="margin-top:8px">Spara projektets alla protokoll (zip)</button></details>`;
};
const parkFil = async m => {
  const b = await las(o => o.get('pdf:' + S.id + ':' + m.id));
  if (!b) throw Error('saknas');
  return new File([b], m.namn, { type: 'application/pdf' });
};
const parkOpp = async id => {
  const m = parkiv.find(x => x.id === id);
  let f;
  try {
    f = await parkFil(m);
  } catch (e) {
    console.error(e);
    toast('Protokollet kunde inte läsas.');
    return;
  }
  if (navigator.canShare?.({ files: [f] })) {
    const dela = () =>
      navigator.share({ files: [f] }).catch(e => {
        if (e.name === 'NotAllowedError') toast('Tryck på Dela för att öppna protokollet.', dela, 'Dela');
        else if (e.name !== 'AbortError') {
          console.error(e);
          toast('Delningen fungerade inte.');
        }
      });
    return dela();
  }
  try {
    await saveFile(f.name, f);
  } catch (e) {
    console.error(e);
    toast('PDF-filen sparades inte. Försök igen.');
  }
};
const parkBort = async id => {
  const m = parkiv.find(x => x.id === id),
    pid = S.id;
  let b;
  try {
    b = await las(o => o.get('pdf:' + pid + ':' + id));
    await skriv(o => {
      o.delete('pdm:' + pid + ':' + id);
      o.delete('pdf:' + pid + ':' + id);
    });
  } catch (e) {
    console.error(e);
    toast('Protokollet kunde inte tas bort.');
    return;
  }
  parkiv = parkiv.filter(x => x !== m);
  render();
  $('#park') && ($('#park').open = true);
  toast('Det sparade protokollet är borttaget.', async () => {
    await skriv(o => {
      o.put(m, 'pdm:' + pid + ':' + id);
      o.put(b, 'pdf:' + pid + ':' + id);
    });
    if (S.id === pid) {
      parkiv.push(m);
      render();
      $('#park') && ($('#park').open = true);
    }
  });
};
