# Tehnični načrt: 002 – Iskanje in filtriranje vaj

Podlaga: [spec.md](spec.md) (F03, US-18). Sheme baze, migracij in odvisnosti ne spreminjamo.

## 1. Datoteke

### Backend

| Datoteka | Sprememba |
| --- | --- |
| `backend/src/program-exercises.ts` | `GET /` v `exerciseCatalogRouter`: preverjanje query parametrov z Zod in filtriranje v `findMany` |
| `backend/src/program-exercises.integration.test.ts` | nov `describe` za filtre; obstoječi testi ostanejo nespremenjeni |

Router je že registriran v `app.ts` za prijavljene uporabnike, zato `app.ts` ostane enak.

### Frontend

| Datoteka | Sprememba |
| --- | --- |
| `frontend/src/data/exercise-filters.ts` | nova: čisti funkciji `filterExercises` in `filterOptions` |
| `frontend/src/data/exercise-filters.test.ts` | nova: enotski test obeh funkcij |
| `frontend/src/components/ExercisePlanner.tsx` | v `TargetsForm` iskalno polje, dva spustna seznama in gumb »Clear filters« |
| `frontend/src/components/ExercisePlanner.test.tsx` | dodani novi testi filtrov; obstoječi testi ostanejo nespremenjeni |

`frontend/src/api/exercises.ts` ostane nespremenjen (glej točko 3).

### Dokumentacija

- `docs/02-funkcionalnosti-in-obseg.md`: F03 ni več le »Predvideno«.
- `docs/04-arhitektura-in-tehnoloski-sklad.md`: vrstica `GET /api/exercises` omeni parametre `search`, `muscleGroup`, `equipment`.
- ADR ni potreben.

## 2. API: `GET /api/exercises`

Parametri so neobvezni:

| Parameter | Pravilo | Filter |
| --- | --- | --- |
| `search` | niz, največ 50 znakov | ime vsebuje niz, ne glede na velike in male črke |
| `muscleGroup` | niz | natanko ta vrednost |
| `equipment` | niz | natanko ta vrednost |

- Validacija: `z.strictObject({ search: z.string().max(50).optional(), muscleGroup: z.string().optional(), equipment: z.string().optional() })` nad `req.query`. Neznan parameter, predolg `search` ali podvojen parameter (`?search=a&search=b`) vrnejo `400` (`throw new HttpError(400, …)`).
- Poizvedba: `where: { isActive: true, name: { contains: search, mode: 'insensitive' }, muscleGroup, equipment }`. Prisma preskoči `undefined` vrednosti, zato brez parametrov odgovor ostane enak kot doslej. `isActive: true` je vedno prisoten, zato neaktivne vaje nikoli niso vrnjene.
- Razvrščanje (`name`, `id`) in oblika odgovora `{ exercises: [...] }` ostaneta nespremenjena; brez zadetkov je odgovor `{ "exercises": [] }` s statusom 200.
- `401` in glava `Cache-Control: no-store` že zagotavlja `requireAuthentication`.

## 3. Filtri v obrazcu Add exercise

Odločitev: filtriranje poteka **v brskalniku nad že naloženim katalogom**, ne z novimi klici API.

- Katalog se naloži enkrat (kot doslej), iz njega pa so sestavljene tudi možnosti spustnih seznamov. Z zahtevki po filtrih bi morali katalog tako ali tako naložiti še enkrat, poleg tega bi potrebovali čakanje med tipkanjem in obravnavo prepozno prispelih odgovorov.
- Frontend zato parametrov ne pošilja; podpora na API je zahtevana v specifikaciji in je pokrita z integracijskimi testi.

Delovanje v `TargetsForm`:

- Stanje `search`, `muscleGroup` in `equipment` je lokalno v obrazcu in se ponastavi ob zaprtju obrazca (obrazec ima `key`).
- Nad izbiro vaje: polje »Search« (`maxLength` 50) in spustna seznama »Muscle group« ter »Equipment«, vsi trije v obstoječi mreži `target-fields`; pod njimi gumb »Clear filters«. Nov CSS ni potreben.
- `filterOptions(catalog, 'muscleGroup')` vrne edinstvene vrednosti, razvrščene po abecedi; prva možnost je vedno »All« (vrednost `''`).
- `filterExercises(catalog, filters)` obdrži vaje, ki ustrezajo vsem trem pogojem (iskanje po imenu brez razlike med velikimi in malimi črkami, natančno ujemanje obeh filtrov).
- Spustni seznam »Exercise« prikaže filtriran seznam, v enaki obliki možnosti kot doslej (`Ime · skupina · oprema`).
- Trenutno izbrana vaja ostane v seznamu, tudi če ne ustreza filtrom, da izbira ne izgine neopazno. Možnost »(no longer in catalog)« za deaktivirano vajo ostane nespremenjena.
- Če ni zadetkov, se pod filtri prikaže navaden `<p className="notice">` z besedilom »No exercises match the filters« (brez `role="alert"`).
- »Clear filters« ponastavi vsa tri polja.
- Preverjanje ob shranjevanju še naprej poteka nad celotnim katalogom, ne nad filtriranim seznamom.
- Polji ne spreminjata obstoječih stanj nalaganja, napake in praznega kataloga v `ExercisePlanner`.

## 4. Skills

| Del | Skill |
| --- | --- |
| razširitev `GET /api/exercises`, Zod validacija, integracijski testi | `nova-api-koncna-tocka` |
| filtri v `TargetsForm`, `filterExercises`, komponentni testi | `nova-komponenta` |
| `pisanje-adr` | se ne uporabi |

Vrstni red: backend z integracijskimi testi → `exercise-filters.ts` z enotskim testom → obrazec s komponentnimi testi → dokumentacija → preverjanje (`npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration -w backend`). Zelen cevovod CI preveri uporabnik po oddaji sprememb.

## 5. Testi

- **Integracijski** (`program-exercises.integration.test.ts`): vaje z naključnimi, edinstvenimi vrednostmi imena, skupine in opreme, da testi ne ovirajo drugih podatkov. Pokriti so: brez parametrov (kot doslej), `search` brez razlike med velikimi in malimi črkami, `muscleGroup`, `equipment`, kombinacija, neaktivna vaja se ne vrne, prazen rezultat, 400 (neznan parameter, `search` z 51 znaki, podvojen parameter), 401, `search=%` ne vrne vseh vaj.
- **Enotski** (`exercise-filters.test.ts`): iskanje, filtri, kombinacija, razvrščene edinstvene možnosti.
- **Komponentni** (`ExercisePlanner.test.tsx`): zoženje seznama, prazen rezultat, »Clear filters«, izbrana vaja ostane v seznamu, možnosti so edinstvene in razvrščene.

## 6. Tveganja

| Tveganje | Ukrep |
| --- | --- |
| Obstoječi `ExercisePlanner.test.tsx` poišče polje z `getByLabelText('Exercise')`, ki išče natančno ujemanje | nove oznake so »Search«, »Muscle group« in »Equipment«; nobena ni natanko »Exercise« |
| Testi pričakujejo natanko enega `role="alert"` in določeno število klicev `fetch` (`toHaveBeenCalledTimes(3)` in `(4)`) | sporočilo o praznem rezultatu nima `role="alert"`, filtri ne sprožajo novih zahtevkov |
| Testi nastavljajo `fetch` z zaporedjem `mockResolvedValueOnce` (seznam, katalog) | zaporedje klicev se ne spremeni; isto velja za `Programs.test.tsx`, ki odpre ta obrazec |
| Testi in uporabniki pričakujejo obstoječe možnosti: `Choose an exercise`, `Squat · Legs · Barbell`, `Squat (no longer in catalog)` | oblika možnosti in prva možnost ostaneta; deaktivirana vaja se ne filtrira |
| Obrazec ohrani osnutek ob osvežitvi po konfliktu (409) | stanje filtrov je v obrazcu in se ob osvežitvi kataloga ne ponastavi; možnosti se izračunajo iz novega kataloga |
| Filter skrije izbrano vajo in jo uporabnik nehote shrani ali izgubi | izbrana vaja ostane v seznamu; preverjanje ob shranjevanju uporablja celoten katalog |
| Prisma `contains` morda ne izogne znakoma `%` in `_`, zato bi `search=%` ujemal vse | integracijski test; če pade, vzorec izogibamo ročno ali filtriramo z `$queryRaw` |
| `Workspace.test.tsx` je znano nestabilen | ni povezan s to nalogo; ob padcu samo tega testa ga zaženemo še enkrat in ga ne spreminjamo |
