# Preizkus MCP strežnika GymTracker

- **Datum:** 2. 12. 2026
- **Orodje:** Claude Code (VS Code), model Sonnet 5.5
- **Strežnik:** `gymtracker` iz `.mcp.json` (tip `stdio`, `node --import tsx mcp-server/src/index.ts`), spec [003](../specs/003-mcp-streznik/spec.md)
- **Okolje:** lokalni backend (`http://localhost:3000`) in lokalna baza; frontend `http://localhost:5173`
- **Avtentikacija:** račun `agent@gymtracker.local` (vloga `MEMBER`, ročno ustvarjen z registracijo v aplikaciji); e-pošta in geslo prek spremenljivk `GYMTRACKER_EMAIL` in `GYMTRACKER_PASSWORD`, geslo ni v repozitoriju
- **Celoten zapis seje:** [mcp-streznik-seja.md](mcp-streznik-seja.md)

## 1. Strežnik je povezan, vidna so tri orodja

V `/mcp` je strežnik `gymtracker` (projektni, poleg `github`) označen kot **Connected**. Podrobnosti prikažejo tri orodja: `isci_vaje` in `povzetek_treningov` sta označena `read-only`, `ustvari_program` ni.

![Seznam MCP strežnikov: gymtracker je povezan](003-mcp-povezan.png)

![Orodja strežnika gymtracker](003-mcp-orodja.png)

## 2. Klici orodij

| # | Poziv agentu | Orodje | Rezultat |
| --- | --- | --- | --- |
| 1 | »Z orodjem isci_vaje poišči vse vaje za mišično skupino Legs.« | `isci_vaje` | prvi poskus: napaka »Login failed: check GYMTRACKER_EMAIL and GYMTRACKER_PASSWORD« (glej opombo spodaj); drugi poskus: ena vaja, `Squat` (Legs, Barbell, id `00000000-0000-4000-8000-000000000001`) |
| 2 | »Z orodjem ustvari_program ustvari program z imenom "Test MCP" in opisom "Program, ustvarjen prek MCP strežnika".« | `ustvari_program` | program ustvarjen, id `e2de0576-0698-445a-8da6-3decd0df55f6`, brez dni in vaj |
| 3 | »Pokliči povzetek_treningov.« | `povzetek_treningov` | `totalCompleted: 0`, vseh 8 tednov (od 2026-10-12 do 2026-11-30) ima 0 |
| 4 | »Pokliči isci_vaje s parametrom search, dolgim 60 znakov.« | `isci_vaje` | `MCP error -32602: Input validation error: Invalid arguments for tool isci_vaje: Too big: expected string to have <=50 characters at search` |

Najmanj dva klica orodij sta uspešna (klici 1 po popravku okolja, 2 in 3), napaka pri klicu 4 pa je pričakovana.

### Iskanje vaj

![Klic orodja isci_vaje](003-klic-isci-vaje.png)

### Ustvarjanje programa

![Klic orodja ustvari_program](003-klic-ustvari-program.png)

Program je viden v aplikaciji, ko se prijavimo kot agent (»My programs«, program je prazen):

![Program Test MCP v aplikaciji pod računom agenta](003-program-v-aplikaciji.png)

### Povzetek treningov in napaka pri neveljavnem vhodu

![Klic povzetek_treningov in napaka -32602](003-povzetek-in-napaka.png)

Račun agenta nima zaključenih treningov, zato je povzetek prazen. To je pričakovano, ne napaka.

## 3. Vir `gymtracker://podatkovni-model`

Poziv agentu: »Preberi MCP vir gymtracker://podatkovni-model in mi naštej entitete, ki jih opisuje.«

Branje vira je uspelo (`readMcpResource`, strežnik `gymtracker`) in je vrnilo vsebino `docs/03-podatkovni-model.md`. Agent je naštel vseh **10 entitet**: `users`, `auth_sessions`, `trainer_links`, `exercises`, `workout_programs`, `program_days`, `program_exercises`, `program_assignments`, `workout_sessions`, `session_sets`. Opisal je tudi povezave (program, dodelitev, izvedba), omejitve (`UNIQUE`), ER-diagram in pravila o posnetku načrta (`plan_snapshot`).

![Agent našteje entitete iz vira podatkovnega modela](003-vir-podatkovni-model.png)

Dve opombi iz seje:

- Prvi poskus branja je agent sam zavrnil z »Invalid tool parameters« (napačni parametri njegovega klica, ne napaka strežnika); naslednji klic `readMcpResource` je uspel.
- Agent je najprej zapisal »9 entitet«, v tabeli pa jih je navedel 10, in se je v isti seji popravil (»tabela ima 10 entitet, ne 9«). Pravilno število je 10.

## 4. Opombe

- **Prvi klic ni uspel zaradi okolja, ne zaradi kode.** Spremenljivki sta bili nastavljeni z `setx`, VS Code pa ni bil popolnoma znova zagnan, zato strežnik ni dobil novih vrednosti in je API prijavo zavrnil. Po popolnem ponovnem zagonu (zaprta vsa okna VS Code, ne le »Reload Window«) je isti klic uspel. Opomba je dodana v `mcp-server/README.md`.
- **Obravnava napak:** pri napačnih prijavnih podatkih strežnik ni padel, ampak je vrnil razumljivo sporočilo. Pri neveljavnem vhodu (60 znakov) je napako vrnil že preverjevalnik vhoda (`-32602`), brez klica API.
- **Vir `gymtracker://podatkovni-model`:** preizkušen v Claude Code (razdelek 3); branje je uspelo. Prej je bilo delovanje prek protokola stdio preverjeno že pri izvedbi naloge 6.
- Posnetki zaslona so v isti mapi (`docs/agentno/003-*.png`).
