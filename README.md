# Riskanalys och besiktning

Fältverktyg för Videntes. Appen följer ett projekt från karta till protokoll:

1. **Karta:** rita schakt och bergschakt på en kartbild, ange skala och placera objekt.
2. **Åtgärder:** riktvärden för vibrationer räknas ut per objekt. Skapar bilaga 1 (PDF).
3. **Rapport:** riskanalysen som Word-fil från Videntes mallar.
4. **Avisering:** tider, brev och mejl till fastighetsägare.
5. **Besiktning:** rita skador på fasadfoton och i rum. Skapar protokoll (PDF).
6. **Versioner:** lås en version och se vad som har ändrats sedan dess.

## Så är det byggt

- `src/` är koden, uppdelad efter område. Ändra här.
- `index.html` är hela appen i en fil och byggs av `src/`. Ändra den aldrig för hand.
- Projekten sparas bara i webbläsaren (IndexedDB) på den egna enheten. Fotona ligger för sig i databasen, se `src/lagring.js`.
- `sw.js` gör att appen öppnas utan täckning.
- `verktyg/rapportmall.py` bygger in nya Word-mallar.

## Ändra och testa

Kräver Node 22.

```
npm ci
npx playwright install chromium
npm run bygg
npm run lint
npm test
```

`npm run format` rättar formateringen. GitHub kör alla kontroller i Chromium och i Safaris motor (WebKit) på varje pull request och på `main`.

## Publicera

1. Höj versionen i `version.txt`.
2. Kör `npm run bygg`. Testet stoppar om `index.html` inte stämmer med `src/`.
3. Slå ihop till `main`. GitHub Pages publicerar.

## Regler som inte får brytas

- Alla äldre projektfiler med `"v":2` ska gå att öppna. Saknade fält fylls i av `nor`.
- Text från användaren går genom `esc` i html, `xe` i Word och `nyPdf` i PDF.
- Ett nytt fält med fri text läggs till i `FRI`. Annars går projektfilen inte att öppna om texten innehåller `<`, `>` eller `"`.
- Efter 2026-12-21c har databasen fotona för sig. En äldre version av appen visar då inga foton, så backa inte till en version före den.
