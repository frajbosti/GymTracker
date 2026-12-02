# AGENTS.md – navodila za kodirnega agenta (GymTracker)

GymTracker je spletna aplikacija za načrtovanje treningov, beleženje serij in spremljanje napredka.
Vloge: `MEMBER`, `TRAINER`, `ADMIN`. Monorepo z npm workspaces: `frontend`, `backend` in `mcp-server`.

## Ukazi (iz korena repozitorija, Windows PowerShell)

| Namen | Ukaz |
| --- | --- |
| Namestitev | `npm ci` |
| Baza (Docker Desktop mora teči) | `npm run db:up`, nato `npm run db:migrate` |
| Prisma client po spremembi sheme | `npm run db:generate` |
| Zagon (frontend :5173, API :3000) | `npm run dev` |
| Lint (Biome, frontend + backend) | `npm run lint` |
| Preverjanje tipov | `npm run typecheck` |
| Enotski in komponentni testi | `npm test` |
| Testi s pokritostjo | `npm run test:coverage` |
| Integracijski testi backenda (potrebujejo bazo) | `npm run test:integration -w backend` |
| Build | `npm run build` |

Posamezen workspace: dodaj `-w frontend` ali `-w backend` (npr. `npm test -w frontend`).
- Agent v peskovniku nima omrežja: `npm install`/`npm ci` in ukaze z Dockerjem naj zažene uporabnik (agent napiše točen ukaz).

## Struktura projekta

- `frontend/src/` – React 19 + TypeScript + Vite + Tailwind
  - `api/` – klici REST API (en modul na področje, npr. `programs.ts`)
  - `components/` – React komponente (`PascalCase.tsx`) in njihovi testi (`*.test.tsx`)
  - `data/` – čista logika brez UI (npr. `workouts.ts`, `validateSet`)
  - `App.tsx`, `Root.tsx` – usmerjanje in ogrodje aplikacije
- `backend/src/` – Express 5 + TypeScript + Zod + Prisma 6
  - en modul na področje (`programs.ts`, `workouts.ts`, `progress.ts` …), registriran v `app.ts`
  - `permissions.ts` – preverjanje lastništva in povezave trener–član
  - `auth.ts` – JWT avtentikacija, `config.ts` – okoljske spremenljivke
- `backend/prisma/` – `schema.prisma`, `migrations/`, `seed.ts`
- `mcp-server/` – MCP strežnik (stdio, `@modelcontextprotocol/sdk`), kliče REST API kot račun agenta; navodila v `mcp-server/README.md`
- `docs/` – dokumentacija (glej spodaj)
- `.github/workflows/ci-cd.yml` – CI/CD (lint, build, test, deploy)

## Dokumentacija – kdaj jo prebrati

| Datoteka | Preberi, ko … |
| --- | --- |
| `docs/02-funkcionalnosti-in-obseg.md` | dodajaš funkcionalnost (vloge, pravila dostopa, F01–F14) |
| `docs/03-podatkovni-model.md` | spreminjaš ali bereš podatke iz baze |
| `docs/04-arhitektura-in-tehnoloski-sklad.md` | dodajaš API končno točko |
| `docs/05-uporabniske-zgodbe.md` | pišeš specifikacijo ali sprejemne kriterije (US-01 do US-16) |
| `docs/wireframes/DESIGN.md` | delaš na videzu strani |
| `docs/adr/` | sprejemaš arhitekturno odločitev (predloga: `adr-template.md`) |
| `docs/specs/NNN-ime/` | implementiraš funkcionalnost po specifikaciji (`spec.md` → `plan.md` → `tasks.md`) |

## Konvencije

- TypeScript povsod, ES moduli (`import`/`export`), brez `any`, če ni nujno.
- Backend datoteke: `kebab-case.ts`; frontend komponente: `PascalCase.tsx`.
- Vhodne podatke na backendu vedno preveri z **Zod**; dostop preveri na backendu (`permissions.ts`). Napake: 400 neveljavni podatki, 401 neprijavljen, 403 ni dovoljeno, 404 ne obstaja, 409 konflikt.
- API poti so pod `/api/...`, imena v množini (`/api/programs`).
- Testi so ob kodi: `*.test.ts(x)` = enotski/komponentni (brez baze), `*.integration.test.ts` = backend z bazo (Supertest).
- Besedilo v uporabniškem vmesniku je v angleščini (kot obstoječa aplikacija); dokumentacija v `docs/` je v slovenščini.
- Dela naj bodo majhna: spremeni samo tisto, kar zahteva naloga. Ne dodajaj novih knjižnic brez potrditve.
- Izberi najpreprostejšo rešitev, ki izpolni spec; brez transakcij in optimizacij, ki jih spec ne zahteva.

## Pravilo pred oddajo spremembe

Preden rečeš, da je naloga končana, **sam zaženi** in popravi napake:

1. `npm run lint`
2. `npm run typecheck`
3. `npm test`
4. če si spreminjal backend: `npm run test:integration -w backend` (baza mora teči)

Opomba: `frontend/src/components/Workspace.test.tsx` je znano nestabilen (race condition). Če pade samo ta test, ga zaženi še enkrat, ne spreminjaj ga.

## Brez izrecne potrditve uporabnika NE spreminjaj

- `backend/prisma/migrations/` in `backend/prisma/schema.prisma` (migracije baze)
- `.github/workflows/` (CI/CD)
- `.env`, `.env.*` (razen `.env.example`), `docker-compose.yml`, `backend/Dockerfile`
- `biome.json`, `package.json` odvisnosti, `package-lock.json`
- `.claude/settings.json`, `.mcp.json` (nastavitve agenta)

## Varnostne omejitve (nastavljene v `.claude/settings.json`)

- Agent **ne sme brati** `.env` datotek in zasebnih ključev (`*.pem`, `*.key`).
- Prepovedani ukazi: `rm -rf`, `git push --force`, `git reset --hard`, `npm publish`.
- Git (commit, push, PR) dela uporabnik sam v GitHub Desktop; agent ne izvaja `git push`.
- Gesla in žetoni so samo v GitHub Secrets, nastavitvah storitev in lokalnih `.env`, nikoli v kodi.

## Skills (`.claude/skills/`)

- `nova-api-koncna-tocka` – dodajanje nove REST končne točke v backend s testi
- `nova-komponenta` – dodajanje nove React komponente/strani s testom
- `pisanje-adr` – zapis nove arhitekturne odločitve

## MCP

V `.mcp.json` sta nastavljena:
- **github** – branje issuejev, PR-jev in stanja CI; žeton iz `GITHUB_PERSONAL_ACCESS_TOKEN`.
- **gymtracker** – lasten strežnik (`mcp-server/`): orodja `isci_vaje`, `povzetek_treningov`, `ustvari_program` in vir `gymtracker://podatkovni-model`; prijava z `GYMTRACKER_EMAIL` in `GYMTRACKER_PASSWORD` (okoljski spremenljivki, nastavljeni s `setx`; VS Code je treba nato popolnoma znova zagnati).