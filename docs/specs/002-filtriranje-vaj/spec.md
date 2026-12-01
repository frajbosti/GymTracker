# 002 – Iskanje in filtriranje vaj (F03)

## Uporabniška zgodba

**US-18:** Kot **član ali trener** želim pri dodajanju vaje v program vaje iskati po imenu in jih filtrirati po mišični skupini in opremi, da hitreje najdem pravo vajo.

Funkcionalnost F03 je v `docs/02-funkcionalnosti-in-obseg.md` označena kot »Predvideno«.

## Zahteve

1. `GET /api/exercises` sprejme neobvezne query parametre `search`, `muscleGroup` in `equipment`.
2. V obrazcu **Add exercise** sta nad izbiro vaje polje za iskanje in dva spustna seznama (mišična skupina, oprema).
3. Izbira vaje se sproti zoži glede na iskanje in filtre.

## Sprejemni kriteriji

1. Brez parametrov `GET /api/exercises` vrne vse aktivne vaje kot doslej.
2. `search` išče po imenu vaje, ne glede na velike in male črke (npr. `press` najde »Bench press«).
3. `muscleGroup` in `equipment` vrneta samo vaje z natanko to vrednostjo; parametre je mogoče kombinirati.
4. Neaktivne vaje se nikoli ne vrnejo.
5. Neznan parameter ali `search` daljši od 50 znakov → `400`; brez prijave → `401`.
6. Če ni zadetkov, API vrne `{ "exercises": [] }`, obrazec pa sporočilo **»No exercises match the filters«**.
7. Možnosti v spustnih seznamih so sestavljene iz kataloga (brez podvojitev, razvrščene po abecedi); privzeta možnost je **»All«**.
8. Gumb **»Clear filters«** ponastavi iskanje in oba filtra.
9. Obstoječe dodajanje, urejanje in razvrščanje vaj deluje enako kot prej.

## Testi

- Backend: integracijski test `GET /api/exercises` (brez filtrov, `search`, `muscleGroup`, `equipment`, kombinacija, neaktivne vaje, 400, 401).
- Frontend: komponentni test filtrov v obrazcu (zoženje seznama, prazen rezultat, Clear filters).
- `npm run lint`, `npm run typecheck`, `npm test` in integracijski testi morajo uspeti; CI zelen.

## Izven obsega

- Spremembe sheme baze, urejanje kataloga (F13), filtri na drugih straneh.