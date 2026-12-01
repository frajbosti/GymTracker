---
name: nova-komponenta
description: Uporabi, ko dodajaš novo React komponento ali stran v frontend GymTracker (React + TypeScript + Tailwind), vključno s komponentnim testom (Vitest + Testing Library).
---

# Nova komponenta ali stran (frontend)

## Postopek

1. Preberi `docs/wireframes/DESIGN.md` (videz) in uporabniško zgodbo iz `docs/05-uporabniske-zgodbe.md` ali `docs/specs/`.
2. Komponento ustvari v `frontend/src/components/<Ime>.tsx` (PascalCase, `export default function <Ime>`).
3. Podatke beri prek API modula v `frontend/src/api/` (vzorec `createProgressApi(client)`); komponenta dobi `client` kot prop.
4. Komponenta mora prikazati vsa stanja:
   - nalaganje: `role="status"` (npr. `Loading…`),
   - napaka: `role="alert"` in gumb za ponovni poskus,
   - prazni podatki: jasno sporočilo (npr. `No workouts yet`),
   - podatki.
5. Za zahteve uporabi `AbortController` v `useEffect` in ob odstranitvi komponente zahtevo prekini.
6. Za videz uporabi obstoječe elemente iz `components/ui.tsx` in Tailwind razrede. Besedilo v vmesniku je v angleščini.
7. Če je nova stran, jo dodaj v navigacijo v `App.tsx` / `components/AppShell.tsx` samo za vloge, ki jo smejo videti.

## Test

Ustvari `frontend/src/components/<Ime>.test.tsx` po vzoru `PersonalProgress.test.tsx`:

- prva vrstica: `// @vitest-environment jsdom`
- `fetch` nadomesti z `vi.stubGlobal('fetch', vi.fn()...)`, prijava z `createAuthClient()` in `client.login(...)`
- `afterEach(() => { cleanup(); vi.unstubAllGlobals(); })`
- testiraj: prikaz podatkov, prazno stanje, napako (`role="alert"`) in ponovni poskus
- elemente iščeš po vlogi ali besedilu (`screen.getByRole`, `screen.getByText`), ne po CSS razredih

## Preverjanje (obvezno)

```
npm run lint
npm run typecheck
npm test -w frontend
```