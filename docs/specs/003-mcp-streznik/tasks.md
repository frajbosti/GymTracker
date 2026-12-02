# Naloge: 003 – MCP strežnik za GymTracker

Podlaga: [spec.md](spec.md), [plan.md](plan.md). Naloge izvajamo po vrsti. Ukazi se zaženejo iz korena repozitorija. Backenda, baze in frontenda ne spreminjamo, zato baza za izvedbo nalog ni potrebna; za ročni preizkus (naloga 9) mora teči `npm run db:up`, `npm run db:migrate` in `npm run dev`. Git (commit, push) dela uporabnik.

## Ogrodje

- [x] **1. Delovni prostor `mcp-server`** – nova mapa z `package.json` (`@gymtracker/mcp-server`, `"type": "module"`, skripte `start`, `build`, `typecheck`, `test`, `test:coverage`), `tsconfig.json` (kot backend), `vitest.config.ts`; `"mcp-server"` v `workspaces` korenskega `package.json`; odvisnosti: `@modelcontextprotocol/sdk` (nova), `zod`, `tsx`, `typescript`, `vitest`, `@vitest/coverage-v8`, `@types/node` (iste različice kot v `backend`); `npm install` posodobi `package-lock.json`. Preveri, da SDK deluje z nameščenim Zod 4; če ne, izberi različico SDK, ki ga podpira. Odobreno: `package.json`, `package-lock.json`.
  - Datoteke: `mcp-server/package.json`, `mcp-server/tsconfig.json`, `mcp-server/vitest.config.ts`, `package.json`, `package-lock.json`
  - Skill: ni potreben
  - Preverjanje: `npm ci` uspe; `npm run typecheck -w mcp-server` (po nalogi 2 z vsaj eno datoteko v `src/`); `npm ls @modelcontextprotocol/sdk zod`

- [x] **2. Lint za `mcp-server`** – v `files.includes` dodaj `"mcp-server/src/**"`. Odobreno: `biome.json`.
  - Datoteke: `biome.json`
  - Skill: ni potreben
  - Preverjanje: `npm run lint` uspe; z začasno napako v `mcp-server/src/` (nato odstranjeno) se lint res odzove

## Strežnik

- [x] **3. Odjemalec API** – `createApiClient({ baseUrl, email, password, fetch })`: leno `POST /api/auth/login`, žeton `accessToken` samo v pomnilniku (piškotek ignoriran), `get` in `post` z glavo `Authorization: Bearer`, ob 401 ena ponovna prijava in ponovitev. Napake postanejo razumna sporočila (400 s `fields`, 401 po ponovni prijavi, 403/404/409/5xx, omrežna napaka, odgovor brez JSON); sporočila ne vsebujejo gesla ali žetona. Testi z lažnim `fetch`: en login za več klicev, ponovna prijava ob 401, drugi 401, 400 z `fields`, omrežna napaka, odgovor brez JSON, brez skrivnosti v sporočilih.
  - Datoteke: `mcp-server/src/client.ts`, `mcp-server/src/client.test.ts`
  - Skill: ni potreben
  - Preverjanje: `npm test -w mcp-server -- client`; `npm run typecheck -w mcp-server`

- [x] **4. Orodji za branje** – `isci_vaje` (`search` največ 50 znakov, `muscleGroup`, `equipment`; `GET /api/exercises` samo s podanimi parametri; brez zadetkov »No exercises found«) in `povzetek_treningov` (`z.strictObject({})`; `GET /api/progress/summary`; odgovor v celoti). Vhod preveri Zod; napaka API postane `isError: true`. Testi: URL z in brez parametrov, prazen seznam, 400 postane `isError`, 51 znakov v `search` zavrne Zod brez klica `fetch`, klic povzetka.
  - Datoteke: `mcp-server/src/tools.ts`, `mcp-server/src/tools.test.ts`
  - Skill: ni potreben
  - Preverjanje: `npm test -w mcp-server -- tools`; `npm run typecheck -w mcp-server`

- [x] **5. Orodje `ustvari_program`** – `z.strictObject` z `name` (1–200 znakov po `trim`) in neobveznim `description` (največ 5000); en sam `POST /api/programs`; odgovor `{ id, name, description }`. Neznana polja (npr. `days`) zavrne Zod. Opis orodja pove, da ustvari prazen program. Testi: pravilno telo klica (brez `description`, če ni podan), odgovor z `id`, prazno ali predolgo ime, neznano polje, 400 postane `isError`.
  - Datoteke: `mcp-server/src/tools.ts`, `mcp-server/src/tools.test.ts`
  - Skill: ni potreben
  - Preverjanje: `npm test -w mcp-server -- tools`; `npm run typecheck -w mcp-server`

- [x] **6. Vstopna točka in vir** – `index.ts`: preveri `GYMTRACKER_API_URL` (`z.url()`), `GYMTRACKER_EMAIL`, `GYMTRACKER_PASSWORD`; ob manjkajoči vrednosti izpiše napako na stderr in konča z izhodno kodo 1; ustvari `McpServer`, registrira tri orodja (branji z `readOnlyHint: true`) in vir `gymtracker://podatkovni-model` (`text/markdown`, vsebina `docs/03-podatkovni-model.md` prebrana ob zahtevi prek `import.meta.url`); poveže `StdioServerTransport`. Nobenega `console.log`.
  - Datoteke: `mcp-server/src/index.ts`
  - Skill: ni potreben
  - Preverjanje: `npm run typecheck -w mcp-server`; `npm run build -w mcp-server`; zagon brez spremenljivk (`npm run start -w mcp-server`) izpiše jasno napako in konča; `grep` po `mcp-server/src` ne najde `console.log`

## Povezava in CI

- [x] **7. Registracija v `.mcp.json`** – strežnik `gymtracker` (`stdio`, `node --import tsx mcp-server/src/index.ts`, brez `npx`, da ni težav z ovojnico `cmd /c` na Windows) z `env`: `GYMTRACKER_API_URL` (`${GYMTRACKER_API_URL:-http://localhost:3000}`), `GYMTRACKER_EMAIL` in `GYMTRACKER_PASSWORD` samo prek `${…}`; strežnik `github` ostane nespremenjen. Če `npx` na Windows ne deluje, uporabi `cmd /c npx …`. Odobreno: `.mcp.json`.
  - Datoteke: `.mcp.json`
  - Skill: ni potreben
  - Preverjanje: JSON je veljaven (`Get-Content .mcp.json -Raw | ConvertFrom-Json`); v datoteki ni nobene dejanske skrivnosti; v Claude Code `/mcp` pokaže `gymtracker` kot povezan (po nalogi 9)

- [ ] **8. Deploy ne pade zaradi novega delovnega prostora** – v `backend/Dockerfile` dodaj `COPY mcp-server/package.json mcp-server/` ob obstoječih `COPY` za `frontend` in `backend`; v `ci-cd.yml` (job `build`, korak »Shrani backend (dist + prisma)«) dodaj `mcp-server/package.json` na seznam poti. Nič drugega v obeh datotekah. Odobreno: `Dockerfile`, `ci-cd.yml`.
  - Datoteke: `backend/Dockerfile`, `.github/workflows/ci-cd.yml`
  - Skill: ni potreben
  - Preverjanje: v čisti mapi s kopijo samo datotek, ki jih kopira `Dockerfile` (`package.json`, `package-lock.json`, `frontend/package.json`, `backend/package.json`, `mcp-server/package.json`, `backend/prisma`), uspe `npm ci --workspace backend` in se ne namesti `@modelcontextprotocol/sdk` (preveri z `npm ls`); če je na voljo Docker, še `docker build -f backend/Dockerfile` na takem paketu; pregled razlike obeh datotek (po ena vrstica)

## Dokumentacija in preizkus

- [ ] **9. README, račun agenta in ročni preizkus** – `mcp-server/README.md`: zagon, tri okoljske spremenljivke (PowerShell `$env:…`, trajno `setx`), navodila za ročno registracijo računa `agent@gymtracker.local` v aplikaciji (geslo najmanj 12 znakov, vloga `MEMBER`, 409 = račun že obstaja; `seed.ts` se ne spreminja), seznam treh orodij in vira, opozorilo, naj se za razvoj uporablja lokalna baza, primer seje z vsaj dvema klicema (`isci_vaje`, `ustvari_program` ali `povzetek_treningov`). Nato ročni preizkus v Claude Code (račun agenta ustvari uporabnik) in zapis v `docs/agentno/mcp-streznik-preizkus.md` (vidna tri orodja, vsaj dva klica, rezultati, po potrebi posnetek zaslona).
  - Datoteke: `mcp-server/README.md`, `docs/agentno/mcp-streznik-preizkus.md`
  - Skill: ni potreben
  - Preverjanje: ukazi iz README delujejo kot zapisano; `/mcp` pokaže tri orodja; v aplikaciji pod računom agenta je viden program, ki ga je ustvaril `ustvari_program`; v dokumentih ni gesla

- [ ] **10. Arhitekturna dokumentacija** – v `docs/04-arhitektura-in-tehnoloski-sklad.md` kratka omemba, da MCP strežnik (`mcp-server/`) kliče obstoječi REST API prek računa agenta in ne dostopa do baze. ADR ni potreben.
  - Datoteke: `docs/04-arhitektura-in-tehnoloski-sklad.md`
  - Skill: ni potreben
  - Preverjanje: pregled spremembe

## Zaključek

- [ ] **11. Končno preverjanje** – vsi ukazi uspejo; napake popravimo in preverjanje ponovimo.
  - Datoteke: brez novih sprememb (razen popravkov napak)
  - Skill: ni potreben
  - Preverjanje:
    1. `npm run lint`
    2. `npm run typecheck`
    3. `npm test` (če pade samo `Workspace.test.tsx`, ga zaženi še enkrat in ga ne spreminjaj)
    4. `npm run test:coverage` (CI zažene `test:coverage` v vseh delovnih prostorih)
    5. `npm run build`
    6. `npm run test:integration -w backend` (backend se ne spreminja; zaženemo samo kot potrditev, da se ni nič pokvarilo)
  - Zelen cevovod CI preveri uporabnik po oddaji sprememb.
