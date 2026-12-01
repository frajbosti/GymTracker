# Naloge: 002 – Iskanje in filtriranje vaj

Podlaga: [spec.md](spec.md), [plan.md](plan.md). Naloge izvajamo po vrsti. Ukazi se zaženejo iz korena repozitorija; za integracijske teste mora teči baza (`npm run db:up`, `npm run db:migrate`).

## Backend

- [x] **1. Filtri v `GET /api/exercises`** – Zod `strictObject` za `search` (največ 50 znakov), `muscleGroup` in `equipment`; poizvedba z `contains` (`mode: 'insensitive'`), natančnim ujemanjem obeh filtrov in vedno `isActive: true`. Integracijski testi: brez parametrov (kot doslej), `search` brez razlike med velikimi in malimi črkami, `muscleGroup`, `equipment`, kombinacija, neaktivna vaja se ne vrne, prazen rezultat `{ "exercises": [] }`. Testne vaje imajo naključne, edinstvene vrednosti.
  - Datoteke: `backend/src/program-exercises.ts`, `backend/src/program-exercises.integration.test.ts`
  - Skill: `nova-api-koncna-tocka`
  - Preverjanje: `npm run test:integration -w backend -- program-exercises`

- [x] **2. Testi neveljavnega vhoda in dostopa** – 400 za neznan parameter, `search` z 51 znaki in podvojen parameter; 401 brez prijave; `search=%` ne vrne vseh vaj. Če zadnji test pade, popravimo izogibanje znakov `%` in `_` v `program-exercises.ts`.
  - Datoteke: `backend/src/program-exercises.integration.test.ts` (po potrebi `backend/src/program-exercises.ts`)
  - Skill: `nova-api-koncna-tocka`
  - Preverjanje: `npm run test:integration -w backend -- program-exercises`

## Frontend

- [x] **3. Čista logika filtrov** – `filterExercises(catalog, filters)` (iskanje po imenu brez razlike med velikimi in malimi črkami, natančno ujemanje skupine in opreme) in `filterOptions(catalog, field)` (edinstvene vrednosti, razvrščene po abecedi). Enotski test pokrije iskanje, oba filtra, kombinacijo in možnosti.
  - Datoteke: `frontend/src/data/exercise-filters.ts`, `frontend/src/data/exercise-filters.test.ts`
  - Skill: `nova-komponenta`
  - Preverjanje: `npm test -w frontend -- exercise-filters`

- [x] **4. Filtri v obrazcu Add exercise** – v `TargetsForm` polje »Search« (`maxLength` 50), spustna seznama »Muscle group« in »Equipment« s privzeto možnostjo »All«, gumb »Clear filters« in sporočilo »No exercises match the filters« (navaden `<p className="notice">`, brez `role="alert"`). Izbrana vaja ostane v seznamu, tudi če ne ustreza filtrom; preverjanje ob shranjevanju še naprej uporablja celoten katalog. Novih zahtevkov in novega CSS ni.
  - Datoteke: `frontend/src/components/ExercisePlanner.tsx`
  - Skill: `nova-komponenta`
  - Preverjanje: `npm test -w frontend -- ExercisePlanner` (obstoječi testi morajo uspeti nespremenjeni); ročno v `npm run dev` odpri obrazec Add exercise

- [ ] **5. Komponentni testi filtrov** – zoženje seznama po iskanju in filtrih, prazen rezultat, »Clear filters«, izbrana vaja ostane v seznamu, možnosti so edinstvene in razvrščene, število klicev `fetch` se ne poveča.
  - Datoteke: `frontend/src/components/ExercisePlanner.test.tsx` (samo dodani novi testi)
  - Skill: `nova-komponenta`
  - Preverjanje: `npm test -w frontend -- ExercisePlanner`

## Zaključek

- [ ] **6. Dokumentacija** – F03 ni več le »Predvideno«; vrstica `GET /api/exercises` v tabeli API omeni parametre `search`, `muscleGroup` in `equipment`.
  - Datoteke: `docs/02-funkcionalnosti-in-obseg.md`, `docs/04-arhitektura-in-tehnoloski-sklad.md`
  - Skill: ni potreben
  - Preverjanje: pregled sprememb v obeh dokumentih

- [ ] **7. Končno preverjanje** – vsi ukazi uspejo; napake popravimo in preverjanje ponovimo.
  - Datoteke: brez novih sprememb (razen popravkov napak)
  - Skill: ni potreben
  - Preverjanje:
    1. `npm run lint`
    2. `npm run typecheck`
    3. `npm test` (če pade samo `Workspace.test.tsx`, ga zaženi še enkrat in ga ne spreminjaj)
    4. `npm run test:integration -w backend`
  - Zelen cevovod CI preveri uporabnik po oddaji sprememb.
