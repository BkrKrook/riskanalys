# Riskanalys och besiktning

Fältverktyg för Videntes. Appen följer ett projekt från karta till protokoll:

1. **Karta:** rita schakt och bergschakt på en kartbild, ange skala och placera objekt.
2. **Åtgärder:** riktvärden för vibrationer räknas ut per objekt. Skapar bilaga 1 (PDF).
3. **Rapport:** riskanalysen som Word-fil från Videntes mallar.
4. **Avisering:** tider, brev och mejl till fastighetsägare.
5. **Besiktning:** rita skador på fasadfoton och i rum. Skapar protokoll (PDF).
6. **Versioner:** lås en version och se vad som har ändrats sedan dess.

## Så är det byggt

- `index.html` är hela appen, med jsPDF och Word-mallarna inbyggda. Ingen server och inget byggsteg.
- Projekten sparas bara i webbläsaren (IndexedDB) på den egna enheten.
- `sw.js` gör att appen öppnas utan täckning.
- `verktyg/rapportmall.py` bygger in nya Word-mallar.

## Testa

Kräver Node 22.

```
npm ci
npx playwright install chromium
npm run lint
npm test
```

GitHub kör samma kontroller på varje pull request och på `main`.

## Publicera

1. Höj versionen på båda ställena: `VER` i `index.html` och `version.txt`. Testet stoppar om de skiljer sig åt.
2. Slå ihop till `main`. GitHub Pages publicerar.

## Regler som inte får brytas

- Alla äldre projektfiler med `"v":2` ska gå att öppna. Saknade fält fylls i av `nor`.
- Text från användaren går genom `esc` i html, `xe` i Word och `nyPdf` i PDF.
- Ett nytt fält med fri text läggs till i `FRI`. Annars går projektfilen inte att öppna om texten innehåller `<`, `>` eller `"`.
