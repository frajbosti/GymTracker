# Tehnični načrt: 003 – MCP strežnik za GymTracker

Podlaga: [spec.md](spec.md). Backenda, baze (shema, migracije) in frontenda ne spreminjamo. MCP strežnik kliče samo obstoječe končne točke API.

Odločitve uporabnika: (1) `backend/Dockerfile` in `.github/workflows/ci-cd.yml` smemo minimalno spremeniti, da deploy po združitvi ne pade; (2) `ustvari_program` ustvari samo prazen program; (3) spremembe `package.json`, `package-lock.json`, `biome.json` in `.mcp.json` so odobrene; (4) račun agenta uporabnik ustvari ročno z registracijo v aplikaciji, `seed.ts` ostane nespremenjen. Nova odvisnost je le `@modelcontextprotocol/sdk` (zahteva spec); ostale odvisnosti `mcp-server` (`zod`, `vitest`, `typescript`, `tsx`, `@types/node`, `@vitest/coverage-v8`) so v repozitoriju že v uporabi, uporabimo iste različice kot v `backend`.

## 1. Datoteke

### Novo: `mcp-server/`

| Datoteka | Vsebina |
| --- | --- |
| `mcp-server/package.json` | ime `@gymtracker/mcp-server`, `"type": "module"`; skripte `start` (`tsx src/index.ts`), `build` (`tsc`), `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:coverage` (`vitest run --coverage`) |
| `mcp-server/tsconfig.json` | kot `backend/tsconfig.json` (NodeNext, strict, `rootDir: src`, testi izvzeti iz gradnje) |
| `mcp-server/vitest.config.ts` | kot `backend/vitest.config.ts`, brez izključitve integracijskih testov |
| `mcp-server/src/client.ts` | `createApiClient({ baseUrl, email, password, fetch })`: prijava, žeton v pomnilniku, `get` in `post` z JSON, pretvorba napak v razumljivo sporočilo |
| `mcp-server/src/tools.ts` | tri orodja: Zod shema vhoda + funkcija, ki sprejme odjemalca in vrne `{ content, isError? }` |
| `mcp-server/src/index.ts` | prebere okolje, ustvari `McpServer`, registrira orodja in vir, poveže `StdioServerTransport` |
| `mcp-server/src/client.test.ts` | enotski testi prijave in obravnave napak (lažni `fetch`) |
| `mcp-server/src/tools.test.ts` | enotski testi treh orodij (lažni odjemalec ali lažni `fetch`) |
| `mcp-server/README.md` | zagon, okoljske spremenljivke, račun za agenta, orodja in vir, primer seje z dvema klicema |

### Spremembe obstoječih datotek

| Datoteka | Sprememba |
| --- | --- |
| `package.json` (koren) | `"mcp-server"` v `workspaces` |
| `package-lock.json` | posodobi `npm install` |
| `biome.json` | v `files.includes` dodan `"mcp-server/src/**"` |
| `.mcp.json` | nov strežnik `gymtracker` (glej točko 3) |
| `backend/Dockerfile` | ena vrstica: `COPY mcp-server/package.json mcp-server/` poleg obstoječih `COPY` za `frontend` in `backend` |
| `.github/workflows/ci-cd.yml` | v job `build`, korak »Shrani backend (dist + prisma)«, na seznam poti dodan `mcp-server/package.json` |
| `docs/agentno/mcp-streznik-preizkus.md` | novo, na koncu: ročni preizkus z dvema klicema orodij (po vzoru `mcp-preizkus.md`) |
| `docs/04-arhitektura-in-tehnoloski-sklad.md` | kratka omemba, da MCP strežnik kliče REST API (ADR ni potreben) |

Spremembe zaščitenih datotek so odobrene samo v zgoraj naštetem obsegu; `Dockerfile` in delovni tok ne dobita nič drugega.

## 2. Orodja

Skupna pravila: vhod preveri Zod `strictObject`; odgovor je ena besedilna vsebina (JSON, oblikovan z `JSON.stringify(…, null, 2)`); napaka je `isError: true` z besedilom, strežnik se ne sesuje. Branji imata `annotations.readOnlyHint: true`.

### `isci_vaje` (branje)

| Vhod | Pravilo |
| --- | --- |
| `search` | neobvezen niz, največ 50 znakov |
| `muscleGroup` | neobvezen niz |
| `equipment` | neobvezen niz |

- Klic: `GET /api/exercises` s `URLSearchParams`; vključeni so samo podani parametri (prazen niz izpustimo).
- Odgovor: seznam `{ id, name, muscleGroup, equipment }`; brez zadetkov besedilo »No exercises found«.
- `id` vaje ostane v odgovoru, da ga agent lahko navede pri pogovoru z uporabnikom; `ustvari_program` ga ne potrebuje.

### `povzetek_treningov` (branje)

- Vhod: `z.strictObject({})` (API s parametri vrne 400, zato jih ne pošiljamo).
- Klic: `GET /api/progress/summary`.
- Odgovor: `{ totalCompleted, weeks: [{ weekStart, count }] }` v celoti, kot ga vrne API.

### `ustvari_program` (pisanje)

| Vhod | Pravilo |
| --- | --- |
| `name` | niz, 1–200 znakov (po `trim`) |
| `description` | neobvezen niz, največ 5000 znakov |

Odločitev: orodje ustvari **samo prazen program** (brez dni in vaj). Dni in vaj agent ne dodaja; uporabnik jih doda v aplikaciji.

- Klic: en sam `POST /api/programs` z `{ name, description }` (`description` izpuščen, če ni podan). Uspeh je `201` z `{ program }`.
- Zaporednih klicev, delnih odpovedi in povratkov ni.
- Odgovor: `{ id, name, description }` iz `program` v odgovoru API.
- `z.strictObject`: neznana polja (npr. `days`) zavrne Zod, še preden se pokliče `fetch`.

### Obravnava napak API (skupna za vsa orodja, v `client.ts`)

| Situacija | Sporočilo orodja |
| --- | --- |
| 400 | `API error 400: <error>` + `fields` (če obstajajo), npr. `name: …` |
| 401 po ponovni prijavi | »Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD« |
| 403 / 404 / 409 | `API error <koda>: <error>` |
| 5xx | `API error 500: Internal server error` |
| omrežna napaka (`fetch` vrže) | »Cannot reach GymTracker API at <URL>« |
| odgovor ni JSON | `API error <koda>` brez telesa |

Sporočila nikoli ne vsebujejo gesla ali žetona.

## 3. Prijava, okolje in `.mcp.json`

- Okoljske spremenljivke: `GYMTRACKER_API_URL` (npr. `http://localhost:3000`), `GYMTRACKER_EMAIL`, `GYMTRACKER_PASSWORD`. `index.ts` ob zagonu preveri vse tri (URL z `z.url()`); če kaj manjka, izpiše napako na **stderr** in konča z izhodno kodo 1. Nobena vrednost ni v kodi, testih (tam so izmišljene vrednosti) ali repozitoriju.
- Prijava: `POST /api/auth/login` z `{ email, password }` → `accessToken` (Bearer, velja 3600 s). Žeton hranimo samo v pomnilniku. Piškotek seje (`Set-Cookie`) ignoriramo; Node `fetch` brez glave `Origin` ne sproži preverjanja izvora v `app.ts`.
- Prijava je leno ob prvem klicu. Če API vrne 401, se odjemalec **enkrat** ponovno prijavi in ponovi zahtevek; šele drugi 401 je napaka. Tako sta pokriti potek žetona in ponovni zagon backenda.
- Stdio: na stdout piše samo SDK; vsako beleženje gre na `console.error`, sicer pokvarimo protokol.
- `.mcp.json` (skrivnosti samo prek `${…}`):

```json
"gymtracker": {
  "type": "stdio",
  "command": "npx",
  "args": ["tsx", "mcp-server/src/index.ts"],
  "env": {
    "GYMTRACKER_API_URL": "${GYMTRACKER_API_URL:-http://localhost:3000}",
    "GYMTRACKER_EMAIL": "${GYMTRACKER_EMAIL}",
    "GYMTRACKER_PASSWORD": "${GYMTRACKER_PASSWORD}"
  }
}
```

  Spremenljivke uporabnik nastavi v okolju pred zagonom Claude Code (README, PowerShell: `$env:GYMTRACKER_PASSWORD = '…'`, trajno z `setx`). Agent datotek `.env` ne sme brati, zato jih strežnik ne naloži (knjižnice `dotenv` ne dodajamo).

## 4. Račun `agent@gymtracker.local`

Odločitev: uporabnik **ročno ustvari račun z registracijo v aplikaciji** (obrazec `Registration.tsx`, `POST /api/auth/register`, vloga `MEMBER`; kot trener se agent ne registrira). Koda se zaradi računa ne spreminja in `prisma/seed.ts` ostane nespremenjen. Račun se ne ustvarja samodejno ob zagonu strežnika.

- E-pošta: `agent@gymtracker.local`; prikazno ime npr. `GymTracker Agent`; geslo najmanj 12 znakov, dolgo in naključno, shranjeno samo v lokalnem okolju kot `GYMTRACKER_PASSWORD`.
- Vloga `MEMBER` zadošča za `/api/programs` in `/api/progress`; `/api/exercises` zahteva samo prijavo.
- `seed.ts` že ustvarja `member@`, `trainer@` in `admin@gymtracker.local` s skupnim geslom `SEED_PASSWORD`, `agent@` pa ne; agent zato ne deli razvojnega gesla.
- Če obrazec naslova `.local` zavrne, to javimo uporabniku in ne spreminjamo validacije; `seed.ts` že uporablja isto domeno, zato težave ne pričakujemo.
- Ponovna registracija vrne 409 (račun že obstaja); README to označi kot normalen izid.
- README račun opiše kot postopek v korakih (registracija v aplikaciji, nastavitev treh okoljskih spremenljivk, ponovni zagon Claude Code).
- Agent ima ločene podatke: njegovi programi in treningi niso vidni drugim računom. Posledica: `povzetek_treningov` je za nov račun prazen (`totalCompleted: 0`), dokler se v aplikaciji ne prijavimo kot agent in ne zaključimo vsaj enega treninga; za preizkus z neničelnimi vrednostmi je to treba narediti ročno.

## 5. Vir (resource)

- Registracija: `server.registerResource('podatkovni-model', 'gymtracker://podatkovni-model', { mimeType: 'text/markdown' }, …)`.
- Vsebina: datoteka `docs/03-podatkovni-model.md`, prebrana ob vsaki zahtevi iz poti `new URL('../../docs/03-podatkovni-model.md', import.meta.url)` (enaka globina iz `src/` in `dist/`). Brez kopije v kodi, zato se vir ne razhaja z dokumentacijo.
- Če datoteke ni, je odgovor napaka vira z jasnim sporočilom; strežnik ostane živ.

## 6. Skills

| Del | Skill |
| --- | --- |
| backend (`nova-api-koncna-tocka`) | se ne uporabi, API se ne spreminja |
| frontend (`nova-komponenta`) | se ne uporabi |
| `pisanje-adr` | se ne uporabi (odločitev je v specifikaciji; ADR le, če uporabnik zahteva) |

Vrstni red: `mcp-server/` ogrodje (`package.json`, `tsconfig.json`, `vitest.config.ts`) → `client.ts` s testom → `tools.ts` s testom → `index.ts` (vir, povezava) → `biome.json`, korenski `package.json`, `package-lock.json` → `.mcp.json` → README → račun agenta in ročni preizkus (`docs/agentno/mcp-streznik-preizkus.md`) → preverjanje (`npm run lint`, `npm run typecheck`, `npm test`; backenda ne spreminjamo, zato integracijski testi niso obvezni, a jih po koncu zaženemo, ker je baza za preizkus vseeno potrebna). Zelen cevovod CI preveri uporabnik po oddaji sprememb.

## 7. Testi

Vsi z lažnim `fetch` (`vi.fn()`), brez omrežja in baze:

- **`client.test.ts`**: prva zahteva najprej pokliče `POST /api/auth/login` in nato ciljno končno točko z glavo `Authorization: Bearer <žeton>`; žeton se ponovno uporabi pri drugem klicu (en sam login); 401 sproži eno ponovno prijavo in ponovitev; drugi 401 vrne sporočilo o prijavi; 400 z `fields` se izpiše razumljivo; omrežna napaka; odgovor brez JSON; v sporočilih ni gesla in žetona.
- **`tools.test.ts`**:
  - `isci_vaje`: URL vsebuje samo podane parametre (npr. `?search=squat&equipment=Barbell`), brez parametrov brez poizvedbe, prazen seznam, napaka 400 postane `isError`, 51 znakov v `search` zavrne Zod, še preden se pokliče `fetch`.
  - `povzetek_treningov`: klic `GET /api/progress/summary`, odgovor se vrne v celoti.
  - `ustvari_program`: en sam `POST /api/programs` s pravilnim telesom (`description` izpuščen, če ni podan), odgovor vsebuje `id` in `name`; prazno ali predolgo ime in neznano polje (npr. `days`) zavrne Zod, še preden se pokliče `fetch`; 400 iz API postane `isError`.
- Spec zahteva vsaj iskanje in napako API; zgornje to presega z majhnim naborom primerov.
- Pokritost: `npm run test:coverage` v CI zaženemo že obstoječi korak; `mcp-server` mora imeti skripto, sicer korak pade.
- Ročno (ne v CI): v Claude Code `/mcp` pokaže strežnik `gymtracker`, vidna so tri orodja in vir; klic `isci_vaje` (npr. »Squat«) in `ustvari_program` (nov prazen program je nato viden v aplikaciji pod računom agenta); zapis in posnetki zaslona v `docs/agentno/mcp-streznik-preizkus.md`.

## 8. CI

| Job | Vpliv |
| --- | --- |
| `lint` | `biome lint` zajame `mcp-server/src/**` po spremembi `biome.json` |
| `build` | `npm run build --workspaces` požene `tsc` tudi v `mcp-server`, zato mora skripta `build` obstajati |
| `test` | `npm run test:coverage` požene `vitest run --coverage` v `mcp-server`; za to potrebuje `@vitest/coverage-v8` med `devDependencies` (različica kot v `backend`, `5.1.0`) |
| `build` (artefakt) | `mcp-server/package.json` je dodan na seznam poti artefakta `backend-dist` |
| `deploy` | brez lastne spremembe; `backend/Dockerfile` dobi `COPY mcp-server/package.json mcp-server/`, da `npm ci --workspace backend` najde vse delovne prostore iz `package-lock.json` |

Spremembi `Dockerfile` in `ci-cd.yml` sta minimalni (po ena vrstica) in odobreni; drugih korakov delovnega toka ne spreminjamo. Deploy teče samo ob `push` na `main`, zato ga lokalno ne moremo preizkusiti; zadostuje lokalni preizkus ukaza `npm ci --workspace backend` na kopiji datotek, kot jih kopira `Dockerfile` (glej tveganja).

## 9. Tveganja

| Tveganje | Ukrep |
| --- | --- |
| `backend/Dockerfile` kopira samo `frontend/package.json` in `backend/package.json`, zato bi `npm ci --workspace backend` v jobu `deploy` lahko zaradi novega delovnega prostora v `package-lock.json` padel; artefakt `backend-dist` prav tako vsebuje samo `frontend/package.json` | dodati `COPY mcp-server/package.json mcp-server/` v `Dockerfile` in `mcp-server/package.json` v seznam poti artefakta v `ci-cd.yml` (odobreno); pred oddajo v čisti mapi s kopijo samo datotek, ki jih kopira `Dockerfile` (`package.json`, `package-lock.json`, tri `package.json` delovnih prostorov, `backend/prisma`), zagnati `npm ci --workspace backend` (če je `docker build` na voljo, še ta). Namestitev samo backenda ne sme potegniti odvisnosti `mcp-server` v sliko |
| SDK (`@modelcontextprotocol/sdk`) morda ne podpira nameščene različice `zod` 4 (`^4.6.7`) | po namestitvi preveriti `registerTool` z Zod shemo; če ne deluje, uporabimo različico SDK, ki podpira Zod 4, ne dodajamo druge knjižnice za sheme |
| Pisanje na stdout pokvari protokol stdio | nobenega `console.log`; test, da `index.ts` ne uporablja stdout, ni nujen, a pregled kode in ročni preizkus to preverita |
| `npx` v `.mcp.json` na Windows morda ni zagnan neposredno | če strežnik ne zazna, zamenjati z `"command": "cmd"`, `"args": ["/c", "npx", "tsx", …]`; sprememba ostane v `.mcp.json` |
| Poti v `.mcp.json` (`mcp-server/src/index.ts`) veljajo glede na delovno mapo Claude Code | Claude Code se zaganja iz korena repozitorija; README to navede |
| `${GYMTRACKER_*}` ni nastavljen, zato `.mcp.json` strežnika ne naloži | `index.ts` jasno javi manjkajočo spremenljivko; README opisuje nastavitev pred zagonom |
| Agent ustvari več praznih programov z enakim imenom | API podvojenih imen ne zavrača; v opisu orodja zapisano, da ustvari prazen program; uporabnik jih po potrebi izbriše v aplikaciji |
| Žeton poteče po eni uri | ponovna prijava ob 401 (točka 3) |
| Agent z zapisovalnim orodjem ustvarja podatke v pravi bazi | ločen račun z vlogo `MEMBER`; orodje zapisuje samo v njegove programe; README opozori, naj se za razvoj uporablja lokalna baza |
| Vir `docs/03-podatkovni-model.md` je pri zagonu iz drugega delovnega imenika nedosegljiv | pot je izračunana glede na `import.meta.url`, ne glede na `cwd` |
| Geslo bi lahko prišlo v sporočilo napake ali dnevnik | napake sestavlja samo `client.ts`; test preveri, da sporočila ne vsebujejo gesla in žetona |
| `Workspace.test.tsx` je znano nestabilen | ni povezan z nalogo; ob padcu samo tega testa ga zaženemo še enkrat in ga ne spreminjamo |
