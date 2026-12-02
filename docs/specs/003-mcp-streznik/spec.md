# Specifikacija: 003 – MCP strežnik za GymTracker

## Namen
Agent (npr. Claude Code) lahko prek MCP dostopa do podatkov GymTracker: išče vaje, bere povzetek treningov in ustvari program. MCP strežnik ne dostopa neposredno do baze, ampak kliče obstoječi API backenda.

## Zahteve
1. Mapa `mcp-server/`, TypeScript, uradni MCP SDK (`@modelcontextprotocol/sdk`), transport stdio.
2. Prijava z ločenim računom `agent@gymtracker.local` prek `POST /api/auth/login` (JWT). E-pošta, geslo in URL backenda so samo v okoljskih spremenljivkah (`GYMTRACKER_API_URL`, `GYMTRACKER_EMAIL`, `GYMTRACKER_PASSWORD`), nikoli v kodi ali repozitoriju.
3. Orodja:
   - `isci_vaje` (branje) – `GET /api/exercises` s parametri `search`, `muscleGroup`, `equipment` (iz 002).
   - `povzetek_treningov` (branje) – `GET /api/progress/summary`.
   - `ustvari_program` (pisanje) – ustvari nov program za prijavljenega uporabnika prek obstoječega API.
4. Vir: opis podatkovnega modela iz `docs/03-podatkovni-model.md`.
5. Vhodi orodij so preverjeni z Zod; napake API (npr. 400, 401) orodje vrne kot razumljivo sporočilo, strežnik se ne sesuje.
6. Strežnik je dodan v `.mcp.json` (skrivnosti prek `${…}` iz okolja).
7. `mcp-server/README.md`: zagon, okoljske spremenljivke, ustvarjanje računa za agenta, seznam orodij in virov, primer seje z vsaj dvema klicema orodij.

## Omejitve
- Backenda, baze in frontenda ne spreminjamo (razen če je nujno za račun agenta).
- CI mora ostati zelen: `mcp-server` v npm workspaces s skriptama `test` in `typecheck`, `biome.json` zajame `mcp-server/src/**`, posodobljen `package-lock.json`.
- Najpreprostejša rešitev, ki izpolni zahteve.

## Merila sprejemljivosti
- `npm run lint`, `npm run typecheck`, `npm test` uspejo; CI zelen.
- Enotski testi pokrijejo vsaj klic orodja za iskanje in obravnavo napake API (z lažnim `fetch`).
- V Claude Code so vidna vsa tri orodja; ročni preizkus z vsaj dvema klicema orodij je zapisan v `docs/agentno/mcp-streznik-preizkus.md`.