# GymTracker MCP strežnik

MCP strežnik (transport stdio), prek katerega lahko agent (npr. Claude Code) išče vaje, bere povzetek treningov in ustvari prazen program. Strežnik **ne dostopa do baze**: kliče REST API backenda GymTracker kot ločen uporabnik `agent@gymtracker.local`. Specifikacija: [docs/specs/003-mcp-streznik/spec.md](../docs/specs/003-mcp-streznik/spec.md). Zapis ročnega preizkusa: [docs/agentno/mcp-streznik-preizkus.md](../docs/agentno/mcp-streznik-preizkus.md).

## Zahteve

- Node.js 22.12 ali novejši, odvisnosti nameščene iz korena repozitorija (`npm ci`).
- Tekoč backend (`npm run db:up`, `npm run db:migrate`, `npm run dev`; API privzeto na `http://localhost:3000`).
- Račun agenta (glej spodaj).

> Opozorilo: orodje `ustvari_program` zapisuje v bazo, na katero kaže `GYMTRACKER_API_URL`. Za razvoj uporabljaj lokalni backend in lokalno bazo.

## Okoljske spremenljivke

| Spremenljivka | Pomen |
| --- | --- |
| `GYMTRACKER_API_URL` | URL backenda, npr. `http://localhost:3000` (v `.mcp.json` je to privzeta vrednost) |
| `GYMTRACKER_EMAIL` | e-pošta računa agenta: `agent@gymtracker.local` |
| `GYMTRACKER_PASSWORD` | geslo računa agenta (najmanj 12 znakov) |

Vrednosti so samo v okolju. V kodi, v repozitoriju in v `.mcp.json` ni nobene skrivnosti; `.mcp.json` jih prebere prek `${…}`. Če katera manjka ali `GYMTRACKER_API_URL` ni veljaven URL, strežnik ob zagonu na stderr izpiše imena spremenljivk (ne vrednosti) in se konča.

Nastavitev v PowerShellu. Spremenljivke morajo biti nastavljene **pred** zagonom Claude Code (in VS Code, če ga zaganjaš od tam):

```powershell
# samo za to okno
$env:GYMTRACKER_EMAIL = 'agent@gymtracker.local'
$env:GYMTRACKER_PASSWORD = '<geslo računa agenta>'

# trajno za uporabnika (velja v novih procesih)
setx GYMTRACKER_EMAIL "agent@gymtracker.local"
setx GYMTRACKER_PASSWORD "<geslo računa agenta>"
```

`GYMTRACKER_API_URL` nastaviš le, če backend ne teče na `http://localhost:3000`.

> Opomba: po `setx` VS Code potrebuje **popoln ponovni zagon**: zapri vsa okna VS Code (ne le »Reload Window«) in ga znova odpri. Že odprt proces VS Code ohrani staro okolje, zato strežnik ne vidi novih vrednosti in klic orodja vrne »Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD«. Tako se je zgodilo tudi pri ročnem preizkusu (prvi klic v spodnjem primeru).

## Račun `agent@gymtracker.local`

Račun ustvariš ročno, `prisma/seed.ts` se zanj ne spreminja:

1. Zaženi aplikacijo (`npm run dev`) in odpri stran za registracijo (frontend, `http://localhost:5173`).
2. Vpiši prikazno ime (npr. `GymTracker Agent`), e-pošto `agent@gymtracker.local` in geslo z najmanj 12 znaki. **Ne** izberi registracije kot trener: agent potrebuje vlogo `MEMBER`.
3. Isto geslo shrani v `GYMTRACKER_PASSWORD`.
4. Če račun že obstaja, API vrne 409 (»An account with this email already exists«). To je normalno; uporabi obstoječe geslo.

Agent ima ločene podatke: njegovih programov in treningov drugi računi ne vidijo. Dokler se v aplikaciji ne prijaviš kot agent in ne zaključiš treninga, je `povzetek_treningov` prazen (`totalCompleted: 0`).

## Zagon

Običajno strežnik zažene Claude Code sam prek [.mcp.json](../.mcp.json) (poti so relativne glede na koren repozitorija, zato Claude Code zaženi tam):

```json
"gymtracker": {
  "type": "stdio",
  "command": "node",
  "args": ["--import", "tsx", "mcp-server/src/index.ts"],
  "env": {
    "GYMTRACKER_API_URL": "${GYMTRACKER_API_URL:-http://localhost:3000}",
    "GYMTRACKER_EMAIL": "${GYMTRACKER_EMAIL}",
    "GYMTRACKER_PASSWORD": "${GYMTRACKER_PASSWORD}"
  }
}
```

Ob prvem zagonu Claude Code vpraša za potrditev projektnega strežnika. V `/mcp` mora biti `gymtracker` povezan.

Ročni zagon (za razhroščevanje; strežnik čaka na protokol MCP na stdin, prekini s Ctrl+C):

```powershell
npm run start -w @gymtracker/mcp-server
```

Gradnja in preverjanja: `npm run build -w @gymtracker/mcp-server`, `npm run typecheck -w @gymtracker/mcp-server`, `npm test -w @gymtracker/mcp-server`.

## Orodja

| Orodje | Vrsta | Vhod | API |
| --- | --- | --- | --- |
| `isci_vaje` | branje | `search` (največ 50 znakov), `muscleGroup`, `equipment`; vsi neobvezni | `GET /api/exercises` |
| `povzetek_treningov` | branje | brez vhoda | `GET /api/progress/summary` |
| `ustvari_program` | pisanje | `name` (1–200 znakov), `description` (neobvezen, največ 5000) | `POST /api/programs` |

- `isci_vaje` vrne `id`, `name`, `muscleGroup` in `equipment` ujemajočih vaj, ali »No exercises found«.
- `povzetek_treningov` vrne `totalCompleted` in število zaključenih treningov po tednih (`weeks`).
- `ustvari_program` ustvari **samo prazen program** (brez dni in vaj) za račun agenta in vrne `id`, `name` in `description`. Dni in vaje se dodajo v aplikaciji.

Neveljaven vhod (npr. predolg `search`, neznano polje) se zavrne, še preden se pokliče API; Claude Code ga prikaže kot `MCP error -32602` (glej primer spodaj). Napake API (400, 401, 403, 404, 409, 5xx, nedosegljiv strežnik) orodje vrne kot sporočilo z `isError`. Strežnik se ne sesuje. Če žeton poteče, se odjemalec samodejno prijavi še enkrat; če je prijava zavrnjena, sporočilo opozori na `GYMTRACKER_EMAIL` in `GYMTRACKER_PASSWORD`.

## Vir

| URI | Vsebina |
| --- | --- |
| `gymtracker://podatkovni-model` | opis podatkovnega modela (`text/markdown`), prebran iz [docs/03-podatkovni-model.md](../docs/03-podatkovni-model.md) ob vsaki zahtevi |

## Primer seje

Seja iz ročnega preizkusa v Claude Code (VS Code), 2. 12. 2026, z lokalnim backendom, računom `agent@gymtracker.local` in praznim računom (brez treningov). Celoten zapis: [docs/agentno/mcp-streznik-seja.md](../docs/agentno/mcp-streznik-seja.md), posnetki: [docs/agentno/mcp-streznik-preizkus.md](../docs/agentno/mcp-streznik-preizkus.md). JSON primeri spodaj so **skrajšani primeri**: v seji je agent izpisal povzetke v tabelah, zato surovi odgovori orodij niso prepisani. Polja in oblika ustrezajo izpisu orodja, vrednosti so iz seje, pri povzetku treningov je izpuščenih 6 od 8 tednov.

**1. Iskanje vaj (`isci_vaje`)**

Uporabnik: »Z orodjem isci_vaje poišči vse vaje za mišično skupino Legs.«

Vhod:

```json
{ "muscleGroup": "Legs" }
```

Odgovor (ena vaja, `Squat`):

```json
[
  {
    "id": "00000000-0000-4000-8000-000000000001",
    "name": "Squat",
    "muscleGroup": "Legs",
    "equipment": "Barbell"
  }
]
```

Pri prvem poskusu je klic vrnil »Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD«, ker VS Code po `setx` ni bil popolnoma znova zagnan (glej opombo pri okoljskih spremenljivkah). Po ponovnem zagonu je isti klic uspel.

**2. Ustvarjanje programa (`ustvari_program`)**

Uporabnik: »Z orodjem ustvari_program ustvari program z imenom "Test MCP" in opisom "Program, ustvarjen prek MCP strežnika".«

Vhod:

```json
{ "name": "Test MCP", "description": "Program, ustvarjen prek MCP strežnika" }
```

Odgovor:

```json
{
  "id": "e2de0576-0698-445a-8da6-3decd0df55f6",
  "name": "Test MCP",
  "description": "Program, ustvarjen prek MCP strežnika"
}
```

Program je prazen (brez dni in vaj) in je viden v aplikaciji pod računom agenta (»My programs«).

**3. Povzetek treningov (`povzetek_treningov`)**

Vhod: brez (`{}`). Račun agenta nima zaključenih treningov, zato so vsi tedni 0:

```json
{
  "totalCompleted": 0,
  "weeks": [
    { "weekStart": "2026-10-12", "count": 0 },
    { "weekStart": "2026-10-19", "count": 0 },
    "… (skupaj 8 tednov do 2026-11-30)"
  ]
}
```

**4. Napaka pri neveljavnem vhodu (`isci_vaje`, `search` z 60 znaki)**

Klic se zavrne že pri preverjanju vhoda, API se ne pokliče:

```text
MCP error -32602: Input validation error: Invalid arguments for tool isci_vaje:
Too big: expected string to have <=50 characters at search
```

Koda `-32602` pomeni neveljavne parametre; omejitev 50 znakov ustreza `GET /api/exercises` in shemi orodja.

## Odpravljanje težav

| Simptom | Vzrok in rešitev |
| --- | --- |
| `gymtracker` se v `/mcp` ne prikaže ali ne naloži | spremenljivka `GYMTRACKER_EMAIL` ali `GYMTRACKER_PASSWORD` ni nastavljena v okolju, iz katerega si zagnal Claude Code; nastavi jo in Claude Code zaženi znova |
| »Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD« | račun ne obstaja, geslo je napačno ali je račun deaktiviran; po `setx` VS Code popolnoma znova zaženi (zapri vsa okna) |
| »Cannot reach GymTracker API at …« | backend ne teče ali `GYMTRACKER_API_URL` ni pravilen |
| strežnik se konča ob zagonu | na stderr je navedeno, katere spremenljivke manjkajo ali so neveljavne |
