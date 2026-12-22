const { test, before, after } = require('node:test'),
  assert = require('node:assert/strict');
const { starta, las, pdfText } = require('./hjalp.js');
const { bygg } = require('../bygg.js');
let app;
before(async () => {
  app = await starta();
});
after(() => app.stang());

// ett litet projekt med ett komplett objekt, öppnat i appen och sparat
const PROJEKT = `(async()=>{S=blank();S.id='itest';S.projekt={nr:'100',namn:'Testvägen',sign:'AB',best:'Kunden',entr:'',anl:''};
  S.objs=[O('io1','1','Eken 1','Gatan 1',100,100,{typ:'villa',und:'lera',fas:'trä',grk:'platta',grl:'källare',stom:'trä',bes:'in- och utvändig'})];
  S.prot.io1={fas:[],rooms:[],info:{0:{datum:'2026-01-01'}}};save();await flush();await oppna('itest');po='io1'})()`;
const nyttProjekt = async () => {
  const p = await app.ny();
  await p.T(PROJEKT);
  return p;
};
const pdf = async (p, f) =>
  pdfText(await p.T(`(async()=>{const[d]=await ${f};return d.output('datauristring').split(',')[1]})()`));

test('index.html är byggd av det som ligger i src och version.txt', () => {
  assert.ok(las('index.html') === bygg(), 'index.html är inte byggd. Kör: npm run bygg');
  assert.ok(las('index.html').includes(`const VER = '${las('version.txt').trim()}'`));
});

test('riktvärden: uträknade för hand ur faktorerna', async () => {
  const p = await app.ny();
  const v = o =>
    p.T(`(()=>{const c=calc({kan:'-',satt:false,...${JSON.stringify(o)}});return[c.s,c.p,c.v].map(x=>rnd(x,2))})()`);
  assert.deepEqual(await v({ und: 'lera', typ: 'villa', fas: 'trä', grk: 'platta' }), ['5,40', '3,60', '18,00']); // 9*0,6  6*0,6  18
  assert.deepEqual(await v({ und: 'berg', typ: 'kontor', fas: 'stål', grk: 'spetsburna pålar' }), [
    '21,60',
    '17,28',
    '100,80',
  ]); // 1,2*1,2
  assert.deepEqual(
    await v({ und: 'morän', typ: 'kyrka', fas: 'puts', grk: 'mantelburna pålar', kan: 'kakelugn', satt: true }),
    ['2,43', '1,83', '8,87'],
  ); // 0,65*0,75*0,65*0,8, grund 0,8 utom för sprängning
  assert.deepEqual(await v({ und: '', typ: 'villa', fas: 'trä', grk: 'platta' }), ['–', '–', '–']);
});

test('alla flikar visas utan fel, och ett objekt går att lägga till med klick', async () => {
  const p = await app.ny();
  await p.click('[data-a=nytt]');
  await p.fill('#pj-nr', '7');
  await p.fill('#pj-sign', 'AB');
  await p.T(`S.bg={src:document.createElement('canvas').toDataURL(),h:600,m:.5};render()`);
  await p.click('[data-a=ny]');
  await p.click('.map svg');
  await p.fill('#f-adr', 'Gatan 9');
  for (const t of ['tabell', 'rapport', 'avis', 'besikt', 'ver', 'karta']) {
    await p.click(`[data-tab=${t}]`);
    assert.ok((await p.innerText('#app')).length > 50, t);
  }
  await p.click('[data-tab=hem]');
  await p.waitForSelector('#hl .lank');
  assert.match(await p.innerText('#hl'), /7/);
  assert.deepEqual(p.fel, []);
});

test('projektfil: citattecken och < i alla textfält överlever, och blir aldrig html', async () => {
  const p = await nyttProjekt(),
    X = `"'<b class=intrang>&amp;`;
  await p.T(`(()=>{const o=S.objs[0],X=${JSON.stringify(X)};for(const k in S.projekt)S.projekt[k]=X;Object.assign(o,{fast:X,adr:X,kom:X,fran:{titel:X,nr:X},ag:{...AG0,fn:X,en:X,gata:X,pnr:X,ort:X,tel:X,epost:X,fler:[{namn:X,gata:X,pnr:X,ort:X,epost:X}],kon:{namn:X,titel:X,tel:X,epost:X,agm:true}},av:{0:{datum:'2026-01-01',start:'08:00',slut:'09:00',nar:'2026-01-01T08:00',skm:X}}});
    S.avs={ul:X,epost:X,tel:X,man1:X};S.brev={0:X+brevD(0)};S.risk={omf:'liten',und:'berg',mot:X,ok:{date:'2026-01-01',sign:X}};S.rumsb=[{s:'ZZ',b:X}];
    S.prot.io1={fas:[],rooms:[{id:'ir1',namn:X,c:{},anm:X}],delar:[{id:'id1',namn:X,datum:'',sign:X}],info:{0:{anm:X,narv:X,vader:X,temp:X,sign:X}}};
    S.rap={typ:'',av:{},txt:{va:X},kont:{vib:[{namn:X,person:X,roll:X,tel:X,epost:X}]},egna:[{id:'ie1',g:'ovan',t:X,text:X,rv:X}],pk:{pkNamn:X}};A.faststall();A.issue();S.objs[0].typ='bro';S.orsak={io1:X};save()})()`);
  await p.T('flush()');
  const fil = await p.T('JSON.stringify(S)');
  const q = await app.ny();
  await q.T(`lasIn(${JSON.stringify(fil)})`);
  assert.deepEqual(JSON.parse(await q.T('JSON.stringify(S)')), JSON.parse(fil));
  for (const t of ['karta', 'tabell', 'rapport', 'avis', 'besikt', 'ver', 'hem']) {
    await q.T(`tab='${t}';sel=tab==='karta'?'io1':null;agO='io1';forh='io1';sok='b';render()`);
    assert.equal(await q.locator('.intrang').count(), 0, t);
  }
  assert.equal(
    await q.T(
      `new DOMParser().parseFromString(raXml({namn:S.projekt.namn},''),'text/xml').querySelector('parsererror')?.textContent`,
    ),
    undefined,
  );
});

test('projektfil med skript i ett id avvisas', async () => {
  const p = await app.ny();
  await p.T(
    `lasIn(JSON.stringify({...blank(),rap:{typ:'',av:{},txt:{},kont:{},pk:{},egna:[{id:'"><img src=x onerror="window.INTRANG=1">',g:'ovan',t:'',text:'',rv:''}]}}))`,
  );
  await p.T(`tab='rapport';if(S.id)render()`);
  assert.match(await p.innerText('#toast'), /inte en projektfil/);
  assert.equal(await p.evaluate(() => window.INTRANG), undefined);
});

test('äldre projektfil med bara grundfälten går att öppna', async () => {
  const p = await app.ny();
  await p.T(
    `lasIn('{"v":2,"projekt":{"nr":"5","namn":"Gammal"},"objs":[{"id":"o1","nr":"1"}],"versions":[],"logg":[]}')`,
  );
  for (const t of ['karta', 'tabell', 'rapport', 'avis', 'besikt', 'ver']) await p.T(`tab='${t}';render()`);
  assert.equal(await p.innerText('#proj'), '5 Gammal');
  assert.deepEqual(p.fel, []);
});

test('protokollet skriver namn med bokstäver som PDF-typsnittet saknar', async () => {
  const p = await nyttProjekt();
  await p.T(
    `Object.assign(S.objs[0],{ag:{...AG0,fn:'Đorđe Łukasz',en:'Kovačević Šimić',gata:'A\u030Agatan 1 – 2',pnr:'1',ort:'Ö😀'}})`,
  );
  const rader = (await pdf(p, 'protPdf()')).flatMap(t => t.rader);
  assert.ok(rader.includes('Dorde Lukasz Kovacevic \x8aimic'), rader.slice(0, 20).join('|')); // š finns i typsnittet, som \x8a
  assert.ok(rader.includes('\xc5gatan 1 \x96 2'));
  assert.ok(rader.includes('1 \xd6?'));
});

test('antal bilagor på försättsbladet stämmer även med fem besiktningstillfällen', async () => {
  const p = await nyttProjekt();
  for (const n of [1, 8, 9, 10, 18, 20, 27]) {
    const [antal, sidor] = await p.T(
      `(async()=>{S.projekt.mb=3;S.prot.io1={fas:[],rooms:Array.from({length:${n}},(_,i)=>({id:'ir'+i,namn:'Rum',c:{},anm:''})),info:Object.fromEntries([0,1,1.01,1.02,2].map(k=>[k,{datum:'2026-01-01'}]))};po='io1';phase=2;const[d]=await protPdf();return[bilN(),d.getNumberOfPages()-2]})()`,
    );
    assert.equal(antal, sidor, n + ' rum');
  }
});

test('lång anmärkning i ett rum trycks inte över raden under', async () => {
  const p = await nyttProjekt();
  await p.T(
    `S.prot.io1.rooms=Array.from({length:30},(_,i)=>({id:'ir'+i,namn:'Rum '+i,c:{},anm:i%4===1?'Spricka i takvinkel mot yttervägg. '.repeat(i===5?60:8).trim():''}));po='io1';phase=0`,
  );
  const t = await pdf(p, 'protPdf()'),
    rum = t.filter(x => x.sida > 2 && /^Rum \d/.test(x.rader[0] || '')),
    anm = t.filter(x => x.sida > 2 && x.rader[0]?.startsWith('Spricka'));
  assert.equal(rum.length, 30);
  assert.equal(anm.length, 8);
  for (const a of anm) {
    const under = Math.max(40, ...rum.filter(r => r.sida === a.sida && r.y < a.y - 1).map(r => r.y));
    assert.ok(a.y - (a.rader.length - 1) * a.radh > under, `${a.rader.length} rader från ${a.y} når raden på ${under}`);
  }
  assert.equal(await p.T('bilN()'), Math.max(...t.map(x => x.sida)) - 2);
});

test('mejlen slutar före hälsning och signatur, brevet har dem kvar', async () => {
  const p = await nyttProjekt();
  await p.T(`(()=>{window.lankar=[];HTMLAnchorElement.prototype.click=function(){lankar.push(this.href)};
    S.avs={ul:'Ulla Ek',epost:'ulla@firma.se',tel:'010',man1:'Bo Ek'};
    Object.assign(S.objs[0],{ag:{fn:'Eva',en:'Al',samma:true,gata:'',pnr:'111 11',ort:'Orten',tel:'',epost:'eva@mejl.se',fler:[]},
      av:{0:{datum:'2027-01-20',start:'08:00',slut:'09:00',man:'1'}}})})()`);
  const text = async brev => {
    await p.T(
      `(async()=>{lankar.length=0;S.brev=${JSON.stringify(brev ? { 0: brev } : {})};await oppnaMejl('io1')})()`,
    );
    return decodeURIComponent((await p.T('lankar[0]')).split('&body=')[1]);
  };
  const std = await text();
  assert.match(std, /^Hej!\r\n\r\n/);
  assert.match(std, /uppdragsledare Ulla Ek via [^\n]*\.$/);
  assert.doesNotMatch(std, /hälsning|Videntes vibrations/);
  const tid = 'Tid {datum} {start} {slut}.';
  assert.equal(await text(tid + '\n\nVänliga hälsningar\nUlla\n\nVidentes'), 'Hej!\r\n\r\nTid 2027-01-20 08:00 09:00.');
  assert.match(await text(tid + '\n\nSista raden.'), /Sista raden\.$/);
  // brevet, som blir papperskopian
  await p.T(`S.brev={};S.objs[0].av[0].via='post'`);
  const brev = (await pdf(p, 'brevPdf([S.objs[0]])')).flatMap(x => x.rader).join(' ');
  assert.match(brev, /Med vänlig hälsning Ulla Ek Videntes vibrations- och omgivningskontroll AB/);
  // protokollmejlet
  await p.T(`(async()=>{for(const[k]of INF)inf()[k]||='1';tab='besikt';render();await A.protmail()})()`);
  const prot = await p.T('pm.text');
  assert.match(prot, /uppdragsledare Ulla Ek via [^\n]*\.$/);
  assert.doesNotMatch(prot, /hälsning|Videntes vibrations/);
});

// ägare med och utan e-post, och en förvaltare
const MED_KONTAKT = `S.avs={ul:'Ulla Ek',epost:'ulla@firma.se',tel:'010',man1:'Bo Ek'};
  Object.assign(S.objs[0],{ag:{...AG0,fn:'Bolaget',samma:true,pnr:'111 11',ort:'Orten',epost:'bolag@mejl.se',kon:{namn:'Eva Al',titel:'förvaltare',tel:'070-1',epost:'eva@mejl.se',agm:false}},
    av:{0:{datum:'2027-01-20',start:'08:00',slut:'09:00',man:'1'}}})`;

test('kontaktperson: får utskicken i stället för ägaren, eller tillsammans med ägaren', async () => {
  const p = await nyttProjekt();
  await p.T(MED_KONTAKT);
  const vem = async (agar, kon, via = '') => {
    await p.T(
      `(()=>{const o=S.objs[0];o.ag.epost='${agar}';Object.assign(o.ag.kon,${JSON.stringify(kon)});o.av[0].via='${via}'})()`,
    );
    return p.T(
      `(()=>{const o=S.objs[0],k=kanal(o);return[k.mail.map(x=>x.epost).join(),k.brev.map(x=>x.namn).join(),pmTill(o).join(),avM(o).join()]})()`,
    );
  };
  const eva = { epost: 'eva@mejl.se', agm: false },
    bada = { ...eva, agm: true };
  // [aviseringsmejl till, brev till, protokollmejl till, det som saknas]
  assert.deepEqual(await vem('bolag@mejl.se', eva), ['eva@mejl.se', '', 'eva@mejl.se', '']);
  assert.deepEqual(await vem('', eva), ['eva@mejl.se', '', 'eva@mejl.se', '']);
  assert.deepEqual(await vem('bolag@mejl.se', bada), [
    'eva@mejl.se,bolag@mejl.se',
    '',
    'eva@mejl.se,bolag@mejl.se',
    '',
  ]);
  assert.deepEqual(await vem('', bada), ['eva@mejl.se', 'Bolaget', 'eva@mejl.se', '']);
  assert.deepEqual(await vem('bolag@mejl.se', eva, 'post'), ['', 'Bolaget', 'eva@mejl.se', '']);
  assert.deepEqual(await vem('bolag@mejl.se', { epost: '' }), ['bolag@mejl.se', '', 'bolag@mejl.se', '']);
  assert.deepEqual(await vem('', { epost: '' }), ['', 'Bolaget', '', '']);
  assert.equal((await vem('bolag@mejl.se', { epost: 'eva@' }))[3], 'giltig e-postadress');
  // en ytterligare adress får fortfarande sitt
  await vem('bolag@mejl.se', eva);
  await p.T(`S.objs[0].ag.fler=[{namn:'Cia',gata:'G',pnr:'1',ort:'O',epost:'cia@mejl.se'}]`);
  assert.deepEqual(await p.T('kanal(S.objs[0]).mail.map(x=>x.epost)'), ['eva@mejl.se', 'cia@mejl.se']);
});

test('kontaktperson: protokollet visar kontakten och vem det skickades till', async () => {
  const p = await nyttProjekt();
  await p.T(MED_KONTAKT);
  await p.T(
    `(async()=>{HTMLAnchorElement.prototype.click=()=>{};for(const[k]of INF)inf()[k]||='1';tab='besikt';render();await A.protmail()})()`,
  );
  assert.match(await p.innerText('#app'), /Kontaktperson: Eva Al, förvaltare, 070-1, eva@mejl.se/);
  assert.match(await p.innerText('#pe-t'), /skickas till eva@mejl.se, inte till ägaren/);
  assert.deepEqual(await p.T('pm.till'), ['eva@mejl.se']);
  await p.T('A.pmfil()');
  assert.equal(await p.inputValue('#i-via'), 'e-post till kontaktperson');
  assert.match(await p.innerText('#toast'), /Skickat via med e-post till kontaktperson/);
  const rader = (await pdf(p, 'protPdf()')).flatMap(t => t.rader);
  for (const r of ['Kontaktperson', 'Eva Al, f\xf6rvaltare', '070-1', 'eva@mejl.se', 'Bolaget', 'bolag@mejl.se'])
    assert.ok(rader.includes(r), r);
  assert.ok(rader.some(r => /^\d{4}-\d\d-\d\d via e-post till kontaktperson$/.test(r)));
  // utan kontaktperson är protokollet som förut
  await p.T('S.objs[0].ag.kon=null');
  assert.ok(!(await pdf(p, 'protPdf()')).flatMap(t => t.rader).includes('Kontaktperson'));
});

test('kontaktperson: läggs till, ändras och tas bort under Avisering, och följer med i objektfilen', async () => {
  const p = await nyttProjekt();
  await p.T(MED_KONTAKT + `;S.objs[0].ag.kon=null;tab='avis';agO='io1';render()`);
  await p.click('[data-kn]');
  assert.match(await p.innerText('#kon-t'), /Utan e-post går allt till ägaren/);
  await p.fill('#kon-namn', 'Eva Al');
  await p.fill('#kon-titel', 'vaktmästare');
  await p.fill('#kon-epost', 'eva@');
  assert.match(await p.innerText('#kon-t'), /ser inte ut som/);
  await p.fill('#kon-epost', 'eva@mejl.se');
  assert.equal(await p.innerText('#kon-t'), 'Avisering och protokoll går till kontaktpersonen, inte till ägaren.');
  await p.check('#kon-agm');
  assert.equal(await p.innerText('#kon-t'), 'Avisering och protokoll går till både kontaktpersonen och ägaren.');
  await p.selectOption('[data-v="io1:via"]', 'post');
  assert.match(await p.innerText('#kon-t'), /post till ägaren/);
  assert.match(await p.innerText('#an-io1'), /Kontakt: Eva Al, vaktmästare/);
  assert.equal(await p.locator('[data-kn]').count(), 0);
  const kon = await p.T('(async()=>{save();await flush();return (await DB.get("itest")).objs[0].ag.kon})()');
  assert.deepEqual(kon, { namn: 'Eva Al', titel: 'vaktmästare', tel: '', epost: 'eva@mejl.se', agm: true });
  await p.click('[data-kd]');
  assert.equal(await p.T('konv(S.objs[0])'), null);
  await p.click('#toast button');
  assert.equal(await p.T('konv(S.objs[0]).namn'), 'Eva Al');
  // objektfilen fyller i en kontaktperson som saknas, men skriver inte över en som finns
  const slaIn = egen =>
    p.T(
      `(()=>{const o=S.objs[0];o.ag.kon=${JSON.stringify(egen)};mi={oid:'io1',s:{ag:{kon:${JSON.stringify(kon)}},prot:{fas:[],rooms:[]}}};A.mija();return konv(o).namn})()`,
    );
  assert.equal(await slaIn(null), 'Eva Al');
  assert.equal(await slaIn({ namn: 'Egen' }), 'Egen');
  assert.deepEqual(p.fel, []);
});

test('protokollmejl: i Windows öppnas ett mejl med mottagare, ämne och text, på iPad delas filen', async () => {
  for (const [platform, dela] of [
    ['Win32', false],
    ['MacIntel', true],
  ]) {
    const p = await nyttProjekt();
    await p.T(MED_KONTAKT);
    await p.evaluate(platform => {
      window.lankar = [];
      window.delat = [];
      Object.defineProperty(navigator, 'platform', { value: platform });
      navigator.canShare = () => true;
      navigator.share = async x => void delat.push(x.title);
      HTMLAnchorElement.prototype.click = function () {
        if (this.href.startsWith('mailto:')) lankar.push(decodeURIComponent(this.href));
      };
    }, platform);
    await p.T(`(async()=>{for(const[k]of INF)inf()[k]||='1';tab='besikt';render();await A.protmail()})()`);
    await p.click('#pm .pri', { clickCount: 3 });
    await p.waitForSelector('#pm', { state: 'detached' });
    const [lankar, delat] = await p.evaluate(() => [window.lankar, window.delat]);
    const amne = 'Protokoll förbesiktning Eken 1, Gatan 1 (100-1)';
    assert.deepEqual(delat, dela ? [amne] : []);
    assert.equal(lankar.length, dela ? 0 : 1); // ett mejl, även vid trippelklick
    if (!dela) assert.ok(lankar[0].startsWith(`mailto:eva@mejl.se?subject=${amne}&body=Hej!`), lankar[0]);
  }
});

test('Word-rapporten tål dolda styrtecken från inklistrad text', async () => {
  const p = await nyttProjekt();
  await p.T(`rap().txt.va='Rad\\u000b ett\\u0002'`);
  assert.equal(
    await p.T(`new DOMParser().parseFromString(raXml({},''),'text/xml').querySelector('parsererror')?.textContent`),
    undefined,
  );
});

test('zip märker filnamn med å, ä och ö som UTF-8', async () => {
  const p = await app.ny();
  const b = await p.T(
    `zip([{n:'ÅÄÖ.pdf',d:new Uint8Array([65]),m:0,c:0,u:1}]).arrayBuffer().then(b=>[...new Uint8Array(b)])`,
  );
  const cd = b.findIndex((_, i) => b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 1);
  assert.equal(b[7] & 8, 8);
  assert.equal(b[cd + 9] & 8, 8);
});

test('ny byggnad på fastigheten ärver inte den flyttade mätpunkten', async () => {
  const p = await nyttProjekt();
  await p.T(`(()=>{S.objs[0].mp={x:5,y:5};sel='io1';A.sub()})()`);
  assert.deepEqual(await p.T('S.objs.map(o=>[o.nr,!!o.mp])'), [
    ['1-1', true],
    ['1-2', false],
  ]);
});

test('ångra ger tillbaka allt, och ångra-kopian påverkas inte av senare ändringar', async () => {
  const p = await nyttProjekt();
  const fore = await p.T(`(()=>{delete S.andr;return JSON.stringify([S.objs,S.prot])})()`);
  await p.T(`(()=>{sel='io1';A.del();S.projekt.namn='ändrat'})()`);
  assert.equal(await p.T('S.objs.length'), 0);
  await p.click('#toast button');
  assert.equal(await p.T('JSON.stringify([S.objs,S.prot])'), fore);
  assert.equal(await p.T('S.projekt.namn'), 'Testvägen');
});

test('två flikar: den andra fliken visar det som skrevs i den första, inget skrivs över', async () => {
  const p = await nyttProjekt(),
    q = await app.flik(p);
  await q.T(`oppna('itest')`);
  await p.T(`(async()=>{S.objs[0].kom='från flik 1';save();await flush()})()`);
  await q.waitForFunction(() => window.T('S.objs[0].kom') === 'från flik 1', null, { timeout: 5000 });
  await q.T(`(async()=>{S.objs[0].adr='från flik 2';save();await flush()})()`);
  assert.deepEqual(await p.T(`DB.get('itest').then(s=>[s.objs[0].kom,s.objs[0].adr])`), ['från flik 1', 'från flik 2']);
});

test('två flikar: osparad ändring kastas inte när den andra fliken sparar', async () => {
  const p = await nyttProjekt(),
    q = await app.flik(p);
  await q.T(`oppna('itest')`);
  await q.T(`(()=>{S.objs[0].adr='skriver just nu';save();clearTimeout(st)})()`); // sparningen väntar fortfarande
  await p.T(`(async()=>{S.objs[0].kom='x';save();await flush()})()`);
  await q.waitForTimeout(300);
  assert.equal(await q.T('S.objs[0].adr'), 'skriver just nu');
});

// projektet med ett foto på objektet och en fasad med skiss och original
const MED_FOTON = `(async()=>{const f=n=>'data:image/jpeg;base64,'+String(n).repeat(3000);S.bg={src:f(1),h:700,m:1};S.objs[0].foto=f(2);
  S.prot.io1.fas=[{id:'if1',src:f(3),orig:f(4),sk:3,h:700,marks:[]}];save();await flush()})()`;
const nycklar = p => p.T(`las(o=>o.getAllKeys(IDBKeyRange.bound('b:','b:~')))`);
const iDatabasen = p => p.T(`las(o=>o.get('p:itest')).then(s=>JSON.stringify(s))`);

test('foton: ligger för sig, skrivs inte om när en text ändras, och projektet blir likadant efter omladdning', async () => {
  const p = await nyttProjekt();
  await p.T(MED_FOTON);
  const fore = await nycklar(p);
  assert.equal(fore.length, 4);
  assert.ok(!(await iDatabasen(p)).includes('data:image'));
  await p.T(`(async()=>{S.objs[0].kom='ny text';save();await flush()})()`);
  assert.deepEqual(await nycklar(p), fore);
  const s = await p.T('JSON.stringify([S.bg,S.objs,S.prot])');
  await p.reload();
  await app.redo(p);
  assert.equal(await p.T(`oppna('itest').then(()=>JSON.stringify([S.bg,S.objs,S.prot]))`), s);
  await p.T(`(async()=>{S.objs[0].kom='efter omladdning';save();await flush()})()`);
  assert.deepEqual(await nycklar(p), fore);
});

test('foton: projekt sparat av en äldre version öppnas och delas upp vid nästa sparning', async () => {
  const p = await nyttProjekt();
  await p.T(MED_FOTON);
  const s = await p.T('JSON.stringify(S)');
  await p.T(`skriv(o=>{o.delete(IDBKeyRange.bound('b:','b:~'));o.put(JSON.parse(${JSON.stringify(s)}),'p:itest')})`);
  await p.reload();
  await app.redo(p);
  const { bg, objs, prot } = JSON.parse(s);
  assert.equal(
    await p.T(`oppna('itest').then(()=>JSON.stringify([S.bg,S.objs,S.prot]))`),
    JSON.stringify([bg, objs, prot]),
  );
  await p.T('(async()=>{save();await flush()})()');
  assert.equal((await nycklar(p)).length, 4);
  assert.equal(
    await p.T(`DB.get('itest').then(s=>s.prot.io1.fas[0].orig===S.prot.io1.fas[0].orig&&!!s.objs[0].foto)`),
    true,
  );
});

test('foton: borttaget foto städas bort och ångra ger tillbaka det, även för ett helt projekt', async () => {
  const p = await nyttProjekt();
  await p.T(MED_FOTON);
  await p.T(`(async()=>{sel='io1';A.nofoto();await flush()})()`);
  assert.equal((await nycklar(p)).length, 3);
  await p.click('#toast button');
  await p.T('flush()');
  assert.equal(await p.T(`DB.get('itest').then(s=>s.objs[0].foto.length)`), 3023);
  const s = await p.T('JSON.stringify(S)');
  await p.T('A.tabort()');
  assert.equal((await nycklar(p)).length, 0);
  await p.click('#toast button');
  await p.waitForFunction(() => window.T('M.length') === 1);
  assert.equal(await p.T(`DB.get('itest').then(s=>JSON.stringify(s))`), s);
});

test('foton: en flik med gammal bild av projektet kan inte lämna det utan foto', async () => {
  const p = await nyttProjekt();
  await p.T(MED_FOTON);
  const q = await app.flik(p);
  await q.T(`(async()=>{await oppna('itest');flikar.onmessage=null})()`); // fliken hinner inte se ändringen
  await p.T(`(async()=>{sel='io1';A.nofoto();await flush()})()`);
  await q.T(`(async()=>{S.objs[0].kom='x';save();await flush()})()`);
  assert.equal(await p.T(`DB.get('itest').then(s=>s.objs[0].foto.length)`), 3023);
});

test('foton: projektfil och säkerhetskopia innehåller fotona', async () => {
  const p = await nyttProjekt();
  await p.T(MED_FOTON);
  const fil = async (f, vad) => {
    const [d] = await Promise.all([p.waitForEvent('download'), p.T(f)]);
    const t = require('fs').readFileSync(await d.path(), 'utf8');
    assert.equal(t.split('data:image').length - 1, 4, vad);
    assert.ok(!t.includes('u0000'), vad);
    return t;
  };
  const kopia = async t => {
    const q = await app.ny();
    await q.T(`lasIn(${JSON.stringify(t)})`);
    assert.equal(await q.T(`DB.get('itest').then(s=>s.prot.io1.fas[0].orig.length)`), 3023);
  };
  await kopia(await fil('sparaFil(S)', 'projektfil'));
  await p.T('A.hem()');
  await kopia(await fil('A.kopia()', 'säkerhetskopia'));
});

// databasen kan bara stängas utifrån i Chromium
test(
  'sparningen fortsätter om webbläsaren stänger databasen',
  { skip: process.env.WEBBLASARE === 'webkit' },
  async () => {
    const p = await nyttProjekt(),
      cdp = await p.context().newCDPSession(p);
    await cdp.send('Storage.clearDataForOrigin', { origin: new URL(p.url()).origin, storageTypes: 'indexeddb' });
    await p.waitForTimeout(200);
    await p.T(`(async()=>{S.objs[0].kom='efteråt';save();await flush()})()`);
    assert.equal(await p.T(`DB.get('itest').then(s=>s.objs[0].kom)`), 'efteråt');
  },
);

test('objektfiler: senast ändrade delen vinner, borttaget förblir borta', async () => {
  const p = await app.ny();
  const r = await p.T(`(()=>{const rum=(id,namn)=>({id,namn,c:{},anm:''}),
    L={fas:[],rooms:[rum('a','gammal'),rum('b','min nyare'),rum('d','raderas')],ch:{a:'1',b:'5',d:'1'},bort:{e:'9'},info:{0:{datum:'2026-01-01'}}},
    R={fas:[],rooms:[rum('a','ny'),rum('b','äldre'),rum('c','tillagd'),rum('e','borttagen här')],ch:{a:'2',b:'3',c:'2',e:'2',i0:'2'},bort:{d:'7'},info:{0:{vader:'Sol'}}};
    const{ut}=slaIhop(L,R);return[ut.rooms.map(x=>x.namn),ut.info[0]]})()`);
  assert.deepEqual(r, [['ny', 'min nyare', 'tillagd'], { datum: '2026-01-01', vader: 'Sol' }]);
});

test('appen öppnas utan täckning', async t => {
  const egen = await starta();
  t.after(() => egen.stang());
  const p = await egen.ny({ serviceWorkers: 'allow' });
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  await egen.redo(p);
  egen.slackServern();
  await p.reload();
  await egen.redo(p);
  assert.equal(await p.innerText('#proj'), 'Riskanalys och besiktning');
  assert.equal(
    await p.evaluate(() =>
      fetch('/finns-inte').then(
        r => r.status,
        () => 'inget svar',
      ),
    ),
    'inget svar',
  );
});
