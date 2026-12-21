// Bygger index.html av delarna i src/. Kör: npm run bygg
// Filerna i APP läggs efter varandra i ett gemensamt block, så ordningen spelar roll och allt når allt.
const fs = require('fs'),
  path = require('path');
const APP = [
  'bas',
  'lagring',
  'karta',
  'tidigare',
  'objekt',
  'startsida',
  'atgarder',
  'avisering',
  'mall',
  'rapport',
  'besiktning',
  'delobjekt',
  'protokollarkiv',
  'besiktningsvy',
  'versioner',
  'vy',
  'foto',
  'pdf',
  'ritlage',
  'projektfil',
  'handelser',
  'uppstart',
];
const las = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

const bygg = () => {
  const delar = {
    STIL: las('src/stil.css'),
    JSPDF: las('node_modules/jspdf/dist/jspdf.umd.min.js').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'),
    APP: APP.map(n => las(`src/${n}.js`))
      .join('')
      .replace('{{VERSION}}', las('version.txt').trim()),
  };
  for (const [k, v] of Object.entries(delar))
    if (/<\/(script|style)/i.test(v)) throw Error(`${k} innehåller en sluttagg och skulle klippa av sidan`);
  return las('src/mall.html').replace(/\{\{(STIL|JSPDF|APP)\}\}/g, (_, k) => delar[k]);
};

module.exports = { bygg };
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, 'index.html'), bygg());
  console.log('index.html är byggd, version ' + las('version.txt').trim());
}
