---
name: nova-api-koncna-tocka
description: Uporabi, ko dodajaš ali spreminjaš REST API končno točko v backendu GymTracker (Express + Zod + Prisma), vključno z integracijskim testom. Ne uporabljaj za spremembe sheme baze.
---

# Nova API končna točka (backend)

## Postopek

1. Preberi `docs/02-funkcionalnosti-in-obseg.md` (vloge, pravila dostopa) in `docs/03-podatkovni-model.md`.
2. Poišči obstoječ modul za to področje v `backend/src/` (npr. `progress.ts`, `workouts.ts`). Če ga ni, ustvari nov `backend/src/<podrocje>.ts` (kebab-case).
3. Napiši router po vzoru obstoječih modulov:
   - `Router()` iz `express`, izvozi `export const <podrocje>Router`.
   - Vhod (params, query, body) preveri z **Zod** (`z.strictObject`, `z.uuid()`), ob napaki vrni 400.
   - Prijavljenega uporabnika dobiš z `authenticatedUser(res)` iz `permissions.ts`.
   - Napake meči z `throw new HttpError(status, 'Message')` (403 ni dovoljeno, 404 ne obstaja, 409 konflikt).
   - Član vidi samo svoje podatke (`memberId` = prijavljeni uporabnik), trener samo povezane člane.
   - Do baze dostopaš s `prisma` iz `db.ts`; seštevke delaj v bazi (`groupBy`, `count`, `$queryRaw`).
4. Nov router registriraj v `backend/src/app.ts`: pot dodaj v seznam z `requireAuthentication` in `requireRoles`, nato `app.use('/api/<pot>', <podrocje>Router)`. Vse poti so pod `/api/`, v množini.
5. Napiši integracijski test `backend/src/<podrocje>.integration.test.ts` po vzoru `progress.integration.test.ts`:
   - `createApp('http://localhost:5173', secret)`, žeton z `jwt.sign` (issuer `gymtracker`, audience `gymtracker-api`), uporabniki z `prisma.user.create` + `authSession`.
   - `beforeAll` požene `prisma migrate deploy`, `afterEach`/`afterAll` počistita testne podatke.
   - Testiraj: uspešen odgovor (200/201), 401 brez žetona, 403 napačna vloga ali tuji podatki, 400 neveljaven vhod, prazni podatki.
6. Če frontend potrebuje klic, dodaj funkcijo v `frontend/src/api/<podrocje>.ts` (vzorec `createProgressApi`).

## Preverjanje (obvezno)

```
npm run lint
npm run typecheck
npm test
npm run test:integration -w backend
```

## Ne naredi

- Ne spreminjaj `schema.prisma` ali migracij brez potrditve uporabnika.
- Ne dodajaj novih knjižnic.