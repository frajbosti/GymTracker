# 001 – Pregled tedenske pogostosti in skupnega števila treningov (F09)

## Uporabniška zgodba

**US-17:** Kot **član** želim videti, koliko treningov sem skupaj zaključil in koliko sem jih zaključil v zadnjih tednih, da lažje spremljam svojo rednost.

Funkcionalnost F09 je v `docs/02-funkcionalnosti-in-obseg.md` označena kot »Predvideno«. S to specifikacijo postane del aplikacije.

## Zahteve

1. Na strani z napredkom (Progress) je nov razdelek **»Training summary«**.
2. Razdelek prikaže **skupno število zaključenih treningov** prijavljenega uporabnika.
3. Razdelek prikaže **število zaključenih treningov po tednih za zadnjih 8 tednov**, vključno s tekočim tednom.
4. Backend ponudi novo končno točko `GET /api/progress/summary`.

## Sprejemni kriteriji

1. Štejejo se samo treningi s statusom `COMPLETED`; treningi `IN_PROGRESS` se ne štejejo.
2. Teden se začne v ponedeljek in konča v nedeljo (ISO teden, UTC). Trening spada v teden glede na `finished_at`.
3. Odgovor vedno vsebuje natanko 8 tednov, razvrščenih od najstarejšega do tekočega; tedni brez treningov imajo `count: 0`.
4. Oblika odgovora (200):
   ```json
   { "totalCompleted": 12, "weeks": [ { "weekStart": "2026-10-12", "count": 2 } ] }
   ```
5. Uporabnik vidi samo svoje treninge (tuji treningi se ne štejejo).
6. Brez prijave → `401`; vloga `ADMIN` → `403`; končna točka ne sprejema query parametrov (`400`).
7. Če uporabnik nima zaključenih treningov, vmesnik prikaže sporočilo **»No completed workouts yet«**.
8. Med nalaganjem je prikazano stanje nalaganja (`role="status"`); ob napaki sporočilo (`role="alert"`) in gumb za ponovni poskus.
9. Obstoječi graf napredka po vaji deluje enako kot prej.

## Testi

- Backend: integracijski test `GET /api/progress/summary` (štetje samo `COMPLETED`, 8 tednov z ničlami, samo lastni treningi, 401, 403, 400).
- Frontend: komponentni test (prikaz števila in tednov, prazno stanje, napaka in ponovni poskus).
- `npm run lint`, `npm run typecheck`, `npm test` in integracijski testi morajo uspeti; cevovod CI mora biti zelen.

## Izven obsega

- Spremembe sheme baze ali migracije.
- Trenerjev vpogled v povzetek člana, osebni cilji (F10), grafi po mesecih.
