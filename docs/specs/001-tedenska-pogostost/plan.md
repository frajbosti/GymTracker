# Tehnični načrt: 001 – Tedenska pogostost in skupno število treningov

Podlaga: [spec.md](spec.md) (F09, US-17). Sheme baze, migracij in odvisnosti ne spreminjamo.

## 1. Datoteke

### Backend

| Datoteka | Sprememba |
| --- | --- |
| `backend/src/training-weeks.ts` | nova: čista funkcija `weekStarts(now)` brez dostopa do baze |
| `backend/src/progress-summary.ts` | nova: `progressSummaryRouter` |
| `backend/src/app.ts` | registracija routerja na `/api/progress/summary`, **pred** `/api/progress` |

### Frontend

| Datoteka | Sprememba |
| --- | --- |
| `frontend/src/api/progress.ts` | tip `TrainingSummaryData` in metoda `summary(signal)` s preverjanjem odgovora |
| `frontend/src/components/TrainingSummary.tsx` | nova: razdelek »Training summary« |
| `frontend/src/components/Workspace.tsx` | na strani Progress pod `PersonalProgress` dodamo `TrainingSummary` |

### Testi

| Datoteka | Preverja |
| --- | --- |
| `backend/src/training-weeks.test.ts` | nova: nedelja 23:59:59.999 in ponedeljek 00:00 UTC, prehod leta, 8 tednov v pravem vrstnem redu |
| `backend/src/progress-summary.integration.test.ts` | nova: samo `COMPLETED`; teden po `finished_at` (ne `started_at`); meje tednov; 8 tednov z ničlami; starejši trening šteje le v skupno število; samo lastni treningi (tudi za trenerja s povezanim članom); 401, 403 (`ADMIN`), 400 (query) |
| `frontend/src/components/TrainingSummary.test.tsx` | nova: število in tedni, prazno stanje, `role="status"`, `role="alert"` in ponovni poskus |

Obstoječi testi (`progress.integration.test.ts`, `PersonalProgress.test.tsx`) ostanejo nespremenjeni in potrjujejo, da graf deluje kot prej (kriterij 9).

### Dokumentacija

- `docs/02-funkcionalnosti-in-obseg.md`: F09 ni več le »Predvideno«.
- `docs/04-arhitektura-in-tehnoloski-sklad.md`: vrstica za `GET /api/progress/summary`.
- ADR ni potreben, ker se arhitektura ne spremeni.

## 2. API

`GET /api/progress/summary`

```json
{
  "totalCompleted": 12,
  "weeks": [
    { "weekStart": "2026-10-12", "count": 2 },
    { "weekStart": "2026-10-19", "count": 0 }
  ]
}
```

Primer je skrajšan; `weeks` ima vedno natanko 8 elementov, od najstarejšega do tekočega tedna.

| Status | Kdaj |
| --- | --- |
| 200 | `MEMBER` ali `TRAINER`, samo lastni treningi |
| 400 | podan je katerikoli query parameter (`z.strictObject({})`) |
| 401 | brez veljavne prijave |
| 403 | vloga `ADMIN` |

- 401 in 403 že zagotavlja obstoječa zaščita poti `/api/progress` v `app.ts`.
- `memberId` je vedno `authenticatedUser(res).id`.
- Poti ne dodamo v `createProgressRouter`, ker ga uporablja tudi trenerjev vpogled (izven obsega). Ločen router mora biti registriran pred `progressRouter`, sicer pot ujame `/:exerciseId` in vrne 400.

## 3. Izračun tednov

1. Backend enkrat na zahtevek prebere `now`.
2. `weekStarts(now)` določi ponedeljek tekočega tedna ob 00:00 UTC (`(getUTCDay() + 6) % 7` dni nazaj) in vrne 8 datumov `YYYY-MM-DD`, od tekočega minus 7 tednov do tekočega.
3. Baza prešteje treninge po tednih (`$queryRaw`):
   - pogoji: `member_id`, `status = 'COMPLETED'`, `finished_at >= prvi ponedeljek` in `finished_at < naslednji ponedeljek`;
   - skupina: `to_char(date_trunc('week', finished_at AT TIME ZONE 'UTC'), 'YYYY-MM-DD')`;
   - `COUNT(*)::int`, da rezultat ni `BigInt`;
   - meji podamo kot ISO niz z `::timestamptz`, da časovni pas seje ne vpliva na rezultat.
4. Rezultat združimo s seznamom 8 tednov; manjkajoči dobijo `count: 0`.
5. `totalCompleted` je ločen `count` vseh lastnih `COMPLETED` treningov brez časovne omejitve.
## 4. Vmesnik

- Stanja: nalaganje (`role="status"`, `Loading training summary…`), napaka (`role="alert"` in gumb `Retry loading summary`), prazno (`totalCompleted === 0` → `No completed workouts yet`), podatki.
- Podatki: skupno število in tabela 8 tednov (začetek tedna, število). Graf ni zahtevan.
- Če je `totalCompleted > 0`, vseh 8 tednov pa ima 0, prikažemo podatke in ne praznega stanja.
- Datume tednov oblikujemo s `timeZone: 'UTC'`.
- Zahtevek prekinemo z `AbortController`. Napaka povzetka ne vpliva na graf in obratno.
- Komponenta ni del `PersonalProgress`, zato je trener v pogledu člana ne vidi.
- `Progress.tsx` (javni demo) ostane nespremenjen.

## 5. Skills

| Del | Skill |
| --- | --- |
| router, `app.ts`, integracijski test, API klic na frontendu | `nova-api-koncna-tocka` |
| `TrainingSummary.tsx`, vključitev v stran, komponentni test | `nova-komponenta` |
| `pisanje-adr` | se ne uporabi |

Vrstni red: `weekStarts` z enotskim testom → router z integracijskim testom → frontend → dokumentacija → preverjanje (`npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration -w backend`). Zelen cevovod CI preveri uporabnik po oddaji sprememb.

## 6. Tveganja

| Tveganje | Ukrep |
| --- | --- |
| Napačen vrstni red routerjev (`summary` obravnavan kot ID vaje) | integracijski test uspešnega odgovora |
| Zamik tedna zaradi lokalnega časovnega pasu | izračun v UTC, testi mejnih trenutkov |
| Integracijski test teče čez polnoč v ponedeljek | testne datume računamo glede na isti `now`; po potrebi ponarejen samo `Date` |
| Zaključen trening brez `finished_at` (starejši zapisi) | šteje v `totalCompleted`, ne pa v noben teden; vsota tednov je lahko manjša od skupne |
| Dodaten zahtevek na strani Progress zmoti teste, ki si sledijo z `mockResolvedValueOnce` | komponenta je ločena; preverimo `Workspace.test.tsx` (znano nestabilen) |
| Povzetek se po zaključku treninga ne osveži sam | naloži se ob vsakem odprtju strani Progress |
| `docs/04` navaja `GET /api/progress?exerciseId=...`, koda pa `/api/progress/:exerciseId` | obstoječe neskladje; popravek je izven obsega te naloge |
