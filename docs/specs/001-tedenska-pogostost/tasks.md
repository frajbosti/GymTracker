# Naloge: 001 – Tedenska pogostost in skupno število treningov

Podlaga: [spec.md](spec.md), [plan.md](plan.md). Naloge izvajamo po vrsti. Ukazi se zaženejo iz korena repozitorija; za integracijske teste mora teči baza (`npm run db:up`, `npm run db:migrate`).

## Backend

- [x] **1. Izračun tednov** – funkcija `weekStarts(now)` vrne 8 ponedeljkov (UTC, `YYYY-MM-DD`) od najstarejšega do tekočega; enotski test pokrije nedeljo 23:59:59.999, ponedeljek 00:00 in prehod leta.
  - Datoteke: `backend/src/training-weeks.ts`, `backend/src/training-weeks.test.ts`
  - Skill: `nova-api-koncna-tocka`
  - Preverjanje: `npm test -w backend -- training-weeks`

- [x] **2. Končna točka `GET /api/progress/summary`** – router vrne `totalCompleted` in 8 tednov (plan, točki 2 in 3); registriran je pred `/api/progress`. Prvi integracijski test preveri uporabnika brez treningov: 200, `totalCompleted: 0`, 8 tednov s `count: 0`.
  - Datoteke: `backend/src/progress-summary.ts`, `backend/src/app.ts`, `backend/src/progress-summary.integration.test.ts`
  - Skill: `nova-api-koncna-tocka`
  - Preverjanje: `npm run test:integration -w backend -- progress-summary`

- [x] **3. Testi štetja** – samo `COMPLETED`; teden po `finished_at`; meje tednov; tedni brez treningov imajo 0; starejši trening in trening brez `finished_at` štejeta le v skupno število.
  - Datoteke: `backend/src/progress-summary.integration.test.ts`
  - Skill: `nova-api-koncna-tocka`
  - Preverjanje: `npm run test:integration -w backend -- progress-summary`

- [x] **4. Testi dostopa** – samo lastni treningi (tudi trener s povezanim članom), 401 brez prijave, 403 za `ADMIN`, 400 ob query parametru.
  - Datoteke: `backend/src/progress-summary.integration.test.ts`
  - Skill: `nova-api-koncna-tocka`
  - Preverjanje: `npm run test:integration -w backend -- progress-summary`

## Frontend

- [x] **5. API klic** – tip `TrainingSummaryData` in metoda `summary(signal)` s preverjanjem odgovora.
  - Datoteke: `frontend/src/api/progress.ts`
  - Skill: `nova-api-koncna-tocka`
  - Preverjanje: `npm run typecheck -w frontend`

- [x] **6. Komponenta `TrainingSummary` s testom** – razdelek »Training summary«: nalaganje, napaka s ponovnim poskusom, prazno stanje »No completed workouts yet«, skupno število in tabela 8 tednov (plan, točka 4). Test pokrije vsa štiri stanja.
  - Datoteke: `frontend/src/components/TrainingSummary.tsx`, `frontend/src/components/TrainingSummary.test.tsx`
  - Skill: `nova-komponenta`
  - Preverjanje: `npm test -w frontend -- TrainingSummary`

- [x] **7. Prikaz na strani Progress** – komponento dodamo pod `PersonalProgress`; trenerjev pogled člana in graf ostaneta nespremenjena.
  - Datoteke: `frontend/src/components/Workspace.tsx`
  - Skill: `nova-komponenta`
  - Preverjanje: `npm test -w frontend`; ročno v `npm run dev` odpri stran Progress
  - [x] Ročni pregled: uporabnik je stran Progress preveril v brskalniku ([prazno stanje](../../agentno/training-summary-prazno.png), [podatki](../../agentno/training-summary-podatki.png)).

## Zaključek

- [x] **8. Dokumentacija** – F09 ni več le »Predvideno«; v tabelo API dodamo `GET /api/progress/summary`.
  - Datoteke: `docs/02-funkcionalnosti-in-obseg.md`, `docs/04-arhitektura-in-tehnoloski-sklad.md`
  - Skill: ni potreben
  - Preverjanje: pregled sprememb v obeh dokumentih

- [x] **9. Končno preverjanje** – vsi ukazi uspejo; napake popravimo in preverjanje ponovimo.
  - Datoteke: brez novih sprememb (razen popravkov napak)
  - Skill: ni potreben
  - Preverjanje:
    1. `npm run lint`
    2. `npm run typecheck`
    3. `npm test` (če pade samo `Workspace.test.tsx`, ga zaženi še enkrat in ga ne spreminjaj)
    4. `npm run test:integration -w backend`
  - Zelen cevovod CI preveri uporabnik po oddaji sprememb.
