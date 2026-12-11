# Bygger in Videntes Word-mallar för riskanalys i index.html.
#
# Kör från repots rot, med sökvägarna till Eriks två mallar:
#   python3 verktyg/rapportmall.py SPRÄNGNING.docx PÅLNING.docx
#
# Skriptet ersätter allt mellan /*MALL*/ och /*SLUT MALL*/ i index.html.
# Mallarna själva läggs aldrig i repot. Det som byggs in är mallens text och format,
# utan exempelbilder, SharePoint-uppgifter och namn på den som sparade mallen.
# Figur 3 byts mot verktyg/figur3_Fd.png, där lera och morän har rätt värden.
import sys, re, json, zlib, base64, zipfile, copy
from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
q = lambda t: '{%s}%s' % (W, t)
XS = '{http://www.w3.org/XML/1998/namespace}space'

# stycken under 4.1 och 4.2 som kan väljas bort, och riktvärdesavsnittet som hör till
ANL = {'Sättning i byggnad': None, 'Kakelugnar och/eller stuckatur': None,
       'Nygjuten betong': 'Riktvärden nygjutna betongkonstruktioner', 'Vibrationskänslig utrustning': None,
       'Transformatorstation/teknikhus': 'Riktvärden för transformatorstation/teknikhus',
       'Vibrationskänslig verksamhet': None, 'Störningskänslig verksamhet': None,
       'VA-ledningar': 'Riktvärden för VA-ledningar', 'Fjärrvärme/fjärrkyla': 'Riktvärden för fjärrvärme/fjärrkyla',
       'El-, tele- och optoledningar': None, 'Energi- och vattenbrunnar': None}
REF = re.compile(r'(Vibrationsrestriktioner enligt punkt|Kontaktuppgifter under punkt) X\.X\.?$')


def text(e): return ''.join(t.text or '' for t in e.iter(q('t')))


def stil(e):
    s = e.find('.//' + q('pStyle'))
    return s.get(q('val')) if s is not None and e.tag == q('p') else ''


def stada(root):
    for e in root.iter():
        for a in list(e.attrib):
            if '}rsid' in a or a.endswith('}paraId') or a.endswith('}textId'): del e.attrib[a]
    # cnfStyle är Words egna tabellanteckningar och räknas om när filen öppnas. Tomma skuggningar gör ingenting
    for e in list(root.iter(q('cnfStyle'))): e.getparent().remove(e)
    for e in list(root.iter(q('shd'))):
        if e.get(q('fill')) == 'auto' and e.get(q('val')) == 'clear': e.getparent().remove(e)
    # bokmärken för innehållsförteckningen skapas på nytt när Word uppdaterar fälten
    for t in ('bookmarkStart', 'bookmarkEnd'):
        for e in list((root.find(q('body')) if root.find(q('body')) is not None else root).iter(q(t))): e.getparent().remove(e)
    for t in ('proofErr', 'lastRenderedPageBreak'):
        for e in list(root.iter(q(t))): e.getparent().remove(e)
    # intilliggande körningar med samma format blir en, så att platshållare hålls ihop
    for p in root.iter(q('p')):
        prev = None
        for k in list(p):
            enkel = k.tag == q('r') and k.find(q('t')) is not None and all(c.tag in (q('rPr'), q('t')) for c in k)
            if not enkel: prev = None; continue
            rp = k.find(q('rPr')); key = etree.tostring(rp) if rp is not None else b''
            if prev is not None and prev[0] == key:
                pt = prev[1].find(q('t')); pt.text = (pt.text or '') + (k.find(q('t')).text or ''); pt.set(XS, 'preserve'); p.remove(k)
            else: prev = (key, k)


def avlanka(root, rels):
    # mejllänkar i mallen pekar på exempeladresser: texten behålls, länken tas bort
    for h in list(root.iter(q('hyperlink'))):
        if rels.get(h.get('{%s}id' % R), '').startswith('mailto:'):
            par = h.getparent(); i = par.index(h)
            for r in list(h):
                rs = r.find('.//' + q('rStyle'))
                if rs is not None: rs.getparent().remove(rs)
                par.insert(i, r); i += 1
            par.remove(h)


def falt(root):
    # innehållskontroller kopplade till mallens fält (Titel1, Kund, PersonVidentes, Datum) blir §namn|reserv§
    for sdt in root.iter(q('sdt')):
        b = sdt.find(q('sdtPr') + '/' + q('dataBinding'))
        if b is None: continue
        f = re.search(r'ns0:(\w+)\[1\]$', b.get(q('xpath'))).group(1)
        pr = sdt.find(q('sdtPr'))
        for x in pr.findall(q('showingPlcHdr')): pr.remove(x)
        rs = list(sdt.find(q('sdtContent')).iter(q('r')))
        res = ''.join(text(r) for r in rs)
        for r in rs[1:]: r.getparent().remove(r)
        r0 = rs[0]
        for x in r0.iter(q('rStyle')):
            if x.get(q('val')) == 'Platshllartext': x.getparent().remove(x)
        for t in r0.findall(q('t')): r0.remove(t)
        t = etree.SubElement(r0, q('t')); t.set(XS, 'preserve'); t.text = '§%s|%s§' % (f, res)


def byt(p, old, new, n=1, hel=False):
    # hel: bara en körning som består av exakt den texten, till exempel den blåmarkerade XXX
    for t in p.iter(q('t')):
        if t.text and (t.text == old if hel else old in t.text):
            t.text = t.text.replace(old, new, n); return True
    raise SystemExit('Hittar inte "%s" i mallen' % old)


ROT = set()  # namnrymder som dokumentets rot redan deklarerar


def ser(e):
    # bara upprepningar av rotens deklarationer tas bort, inte de som bara finns längre in (till exempel a: i bilder)
    return re.sub(r' xmlns:(\w+)="([^"]*)"', lambda m: '' if (m.group(1), m.group(2)) in ROT else m.group(0), etree.tostring(e, encoding='unicode'))


def para(txt, hl=None):
    p = etree.Element(q('p')); pp = etree.SubElement(p, q('pPr')); etree.SubElement(pp, q('pStyle')).set(q('val'), 'Brdtext')
    r = etree.SubElement(p, q('r'))
    if hl: etree.SubElement(etree.SubElement(r, q('rPr')), q('highlight')).set(q('val'), hl)
    t = etree.SubElement(r, q('t')); t.text = txt; t.set(XS, 'preserve')
    return p


def las(path, typ):
    z = zipfile.ZipFile(path)
    rels = {m.group(1): m.group(2) for m in re.finditer(r'Id="(\w+)"[^>]*Target="([^"]*)"', z.read('word/_rels/document.xml.rels').decode())}
    root = etree.fromstring(z.read('word/document.xml'))
    ROT.clear(); ROT.update((k, v) for k, v in root.nsmap.items() if k)
    stada(root); avlanka(root, rels); falt(root)
    body = root.find(q('body')); kids = list(body)
    start = next(i for i, k in enumerate(kids) if stil(k) == 'Rubrik1' and text(k) == 'Uppdragets omfattning och syfte')
    # försättsblad: projektbeställare och kontaktuppgifter
    head = kids[:start]
    kontakt = [k for k in head if 'fornamn.efternamn@videntes.se' in text(k)]
    for k, f in zip(kontakt, ['pk', 'ul']):
        byt(k, 'fornamn.efternamn@videntes.se', '§%sEpost|fornamn.efternamn@videntes.se§' % f)
        byt(k, '070-XXX XX XX', '§%sTel|070-XXX XX XX§' % f)
    byt(next(k for k in head if 'Förnamn Efternamn' in text(k)), 'Förnamn Efternamn', '§pkNamn|Förnamn Efternamn§')
    # avsnitten
    secs = []; cur = None
    for k in kids[start:-1]:
        s = stil(k); t = text(k).strip()
        if s in ('Rubrik1', 'Rubrik2', 'Rubrik3'):
            cur = {'l': int(s[-1]), 't': t, 'x': [ser(k)]}; secs.append(cur)
            if t in ANL: cur['d'] = []
            continue
        if 'uppdrag av XXX AB' in t:
            byt(k, 'XXX AB', '§best|XXX AB§'); byt(k, 'XXX', '§namn|XXX§', hel=True)
        elif t.startswith('Bedömt riskområde'):
            byt(k, 'XX', '§omr|XX§', hel=True)
        elif 'syneförrättning ska utföras inom ca XX' in t:
            byt(k, 'XX', '§besk|XX§', hel=True)
        elif 'Inventeringsområde (inom ca XX meter)' in t:
            byt(k, 'Inventeringsområde (inom ca XX', 'Inventeringsområde (inom ca §omr|XX§'); byt(k, 'Besiktningsområdet (inom ca XX', 'Besiktningsområdet (inom ca §besk|XX§')
        elif k.find('.//' + q('drawing')) is not None and cur['t'] == 'Geologiska förhållanden':
            # exempelkartan från SGU byts mot en blå uppmaning, bildtexten Figur 1 står kvar
            # (mallen har två bilder här: kartan och en ritad form ovanpå den)
            rs = [r for r in k.iter(q('r')) if r.find('.//' + q('drawing')) is not None]
            rs[0].getparent().replace(rs[0], para('Infoga jordartskarta från SGU här.', 'cyan').find(q('r')))
            for r in rs[1:]: r.getparent().remove(r)
            assert 'Infoga jordartskarta' in text(k)
        if 'd' in cur:
            # stycken som går att redigera i appen: texten utan hänvisningen, som appen skriver själv
            if t:
                t2 = REF.sub('', t).strip()
                if t2: cur['d'].append(t2)
            continue
        if cur['t'] == 'Information och kontaktrutiner':
            if t == 'Särskild kontakt och information:': cur['sk'] = ser(k); continue
            if 'Mall Mallsson' in t: cur['x'].append('§§KONTAKTER§§'); continue
        cur['x'].append(ser(k))
    for s in secs: s['x'] = ''.join(s['x'])
    if typ == 'sp': fjarrvarme(secs, kids, start)
    return z, rels, root, kids, start, secs


def fjarrvarme(secs, kids, start):
    # Erik 2026-12: vid sprängning gäller 35 mm/s för fjärrvärmerör och 50 mm/s för kulvert, fasta värden
    va = next(k for k in kids[start:] if k.tag == q('tbl') and text(k).startswith('GrundläggningSprängningsarbete'))
    t = copy.deepcopy(va); rows = t.findall(q('tr'))
    nya = {'Grundläggning': 'Typ', 'Övriga arbeten': 'Pålning, spontning, schaktning', 'Berg': 'Fjärrvärmerör', 'Friktionsmaterial': 'Betongfundament/kulvert',
           '50 mm/s': '35 mm/s', '16 mm/s': '6 mm/s', '25 mm/s': '50 mm/s', '8 mm/s': '6 mm/s'}
    for r in rows[:4]:
        for tt in r.iter(q('t')):
            if tt.text in nya: tt.text = nya[tt.text]
    t.remove(rows[4])
    s = next(s for s in secs if s['t'] == 'Riktvärden för fjärrvärme/fjärrkyla')
    rub = s['x'][:s['x'].index('</w:p>') + 6]
    intro = next(k for k in kids[start:] if text(k).startswith('För arbete vid fjärrvärme'))
    s['x'] = rub + ser(intro) + ser(t) + ser(para('Riktvärdena vid sprängning är fasta och ska inte avståndskorrigeras.'))


def deflate(b):
    c = zlib.compressobj(9, zlib.DEFLATED, -15); return c.compress(b) + c.flush()


def main(sp_path, pa_path):
    z, rels, root, kids, start, sp = las(sp_path, 'sp')
    _, _, _, _, _, pa = las(pa_path, 'pa')
    xml = etree.tostring(root, encoding='unicode')
    ns = xml[:xml.index('>', xml.index('<w:document')) + 1]
    head = ns + '<w:body>' + ''.join(ser(k) for k in kids[:start])
    tail = ser(kids[-1]) + '</w:body></w:document>'
    # Figur 3 i sprängningsmallen: rätt figur och rätt höjd
    fig = open('verktyg/figur3_Fd.png', 'rb').read()
    fw, fh = int.from_bytes(fig[16:20], 'big'), int.from_bytes(fig[20:24], 'big')
    fid = next(i for i, t in rels.items() if t.endswith('.tiff'))
    for s in sp:
        if 'r:embed="%s"' % fid in s['x']:
            cx = int(re.search(r'<wp:extent cx="(\d+)"', s['x']).group(1)); cy = round(cx * fh / fw)
            s['x'] = re.sub(r'(<wp:extent|<a:ext) cx="%d" cy="\d+"' % cx, r'\1 cx="%d" cy="%d"' % (cx, cy), s['x'])
            s['x'] = re.sub(r'descr="[^"]*"', 'descr="Avståndsfaktor Fd enligt SS 460 48 66"', s['x'])
    # paketet: allt utom exempelbilden, SharePoint-delar och dokumentegenskaper med namn
    bort = re.compile(r'^(word/document\.xml|word/_rels/document\.xml\.rels|\[Content_Types\]\.xml|docProps/.*|word/media/image3\.tmp|word/media/image4\.tiff|customXml/(item|itemProps)[1234567]\.xml|customXml/_rels/item[1234567]\.xml\.rels)$')
    skal = []
    for n in z.namelist():
        if bort.match(n): continue
        b = z.read(n)
        if n == 'word/header4.xml':
            # sidhuvudet: projektnamn och datum fylls i av appen, och dokumenttypen blir den som Långelid-rapporten har
            hr = etree.fromstring(b); stada(hr); falt(hr)
            for t in hr.iter(q('t')):
                if t.text == 'Projektdirektiv': t.text = 'Riskanalys markvibrationer'
            assert 'Riskanalys markvibrationer' in text(hr)
            h4 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + etree.tostring(hr, encoding='unicode'); continue
        if n == '_rels/.rels':
            b = re.sub(rb'<Relationship [^>]*Target="docProps/(?:app|custom)\.xml"[^>]*/>', b'', b)
            assert b'app.xml' not in b and b'custom.xml' not in b
        if n == 'word/settings.xml':
            b = re.sub(rb'<w:rsids>.*?</w:rsids>', b'', b, flags=re.S)
            b = b.replace(b'<w:zoom ', b'<w:updateFields w:val="true"/><w:zoom ', 1) if b'updateFields' not in b else b
            assert b'updateFields' in b
        skal.append((n, b))
    skal.append(('word/media/image4.png', fig))
    item5 = z.read('customXml/item5.xml').decode()
    skal = [x for x in skal if x[0] != 'customXml/item5.xml']
    for f, v in [('Titel1', ''), ('PersonVidentes', 'Uppdragsledare'), ('Kund', ''), ('Datum', ''), ('PersonKund', '')]:
        item5 = re.sub(r'<%s>[^<]*</%s>' % (f, f), '<%s>§%s|§</%s>' % (f, f, f), item5)
    rx = z.read('word/_rels/document.xml.rels').decode()
    rx = re.sub(r'<Relationship [^>]*Target="(?:\.\./customXml/item[123467]\.xml|mailto:[^"]*)"[^>]*/>', '', rx)
    rx = re.sub(r'<Relationship [^>]*Target="media/image3\.tmp"[^>]*/>', '', rx)
    rx = rx.replace('media/image4.tiff', 'media/image4.png').replace('</Relationships>', '§§BILD§§</Relationships>')
    assert 'item5.xml' in rx and 'item1.xml' not in rx
    ct = z.read('[Content_Types].xml').decode()
    ct = re.sub(r'<Override PartName="/(?:customXml/itemProps[123467]\.xml|docProps/(?:app|custom)\.xml)"[^>]*/>', '', ct)
    ct = re.sub(r'<Default Extension="(?:tiff|tmp)"[^>]*/>', '', ct)
    ct = ct.replace('<Default Extension="png"', '<Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png"', 1)
    assert 'itemProps5' in ct and 'jpeg' in ct
    ut = []
    for n, b in skal:
        d = deflate(b); ut.append({'n': n, 'c': zlib.crc32(b), 'u': len(b), 'd': base64.b64encode(d).decode()})
    sek = lambda l: [[s['l'], s['t'], s['x']] + ([s['d']] if 'd' in s else []) for s in l]
    spx = [s['x'] for s in sp]
    for s in pa:
        if s['x'] in spx: s['x'] = spx.index(s['x'])
    extra = lambda l: {k: next(s[k] for s in l if k in s) for k in ('sk',)}
    data = {'h4': h4, 'skal': ut, 'rels': rx, 'ct': ct, 'item5': item5, 'head': head, 'tail': tail,
            'sp': sek(sp), 'pa': sek(pa), 'x': extra(sp), 'anl': ANL}
    js = 'const MALL=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';'
    h = open('index.html', encoding='utf-8').read()
    a, b = h.index('/*MALL*/') + len('/*MALL*/'), h.index('/*SLUT MALL*/')
    open('index.html', 'w', encoding='utf-8').write(h[:a] + js + h[b:])
    print('Mallen är inbyggd: %d kB' % (len(js.encode()) // 1024))


if __name__ == '__main__':
    main(*sys.argv[1:3])
