# Dnevnik dela z agentom – 003 MCP strežnik

Orodje: Claude Code (VS Code), model Sonnet 5.5, način Auto.
Specifikacija: `docs/specs/003-mcp-streznik/` (spec.md ročno, plan.md in tasks.md agent).

| # | Korak | Kaj je agent naredil | Moj poseg / popravek | Kaj sem dodal v AGENTS.md ali skill |
| --- | --- | --- | --- | --- |
| 1 | plan.md | Pripravil načrt; sam našel past: Dockerfile kopira samo `package.json` obstoječih workspaceov, zato bi deploy po združitvi padel. Predlagal `ustvari_program` z dnevi in vajami. | Odločil: minimalna sprememba Dockerfile/CI, `ustvari_program` samo prazen program, račun agenta z registracijo (seed nespremenjen). | – |
| 2 | tasks.md | 11 nalog. | Brez posega. | – |
| 3 | naloge 1–2 (ogrodje, lint) | Workspace, tsconfig, vitest, `biome.json`; lint preveril z začasno napako. `npm install` SDK ni uspel (ECONNRESET). | SDK namestil ročno v terminalu (sandbox nima omrežja); preveril `npm ls` (zod deduped). | AGENTS.md: agent v sandboxu nima omrežja, `npm install` zažene uporabnik. |
| 4 | naloga 3 (odjemalec API) | Leno prijavljanje JWT, žeton samo v pomnilniku, ena ponovna prijava ob 401, sporočila brez skrivnosti; testi z lažnim `fetch`. | Brez posega. | – |
| 5 | naloge 4–5 (orodja) | `isci_vaje`, `povzetek_treningov` (read-only), `ustvari_program`; Zod vhodi, napake API kot `isError`. | Brez posega. | – |
| 6 | naloge 6–7 (index.ts, .mcp.json) | Vstopna točka in vir `gymtracker://podatkovni-model`; namesto `npx tsx` izbral `node --import tsx` (Windows). Pisanje v `.mcp.json` mu je bilo zavrnjeno. | `.mcp.json` uredil ročno (zaščita iz `settings.json` deluje). | – |
| 7 | naloga 8 (Dockerfile, CI) | Po ena vrstica v `Dockerfile` in `ci-cd.yml`; pripravil PowerShell simulacijo konteksta Dockerfile. | Simulacijo zagnal sam: `npm ci --workspace backend` uspe, SDK se ne namesti. | – |
| 8 | naloga 9 (README, preizkus) | README in zapis preizkusa. JSON primere v README rekonstruiral iz povzetkov (označeno kot skrajšano). | Ustvaril račun agenta (prvič napačno geslo → izbris v bazi in ponovna registracija); `setx` + popoln ponovni zagon VS Code (prvi klic: »Login failed«); ročni preizkus 4 klicev in branja vira; posnetki. | AGENTS.md: razdelek MCP (strežnik gymtracker, `setx` in ponovni zagon). |
| 9 | naloge 10–11 | docs/04; lint, typecheck, test, coverage, build uspešni. Večkrat napačno trdil, da `tmp-check.ts` še obstaja. | Integracijske teste zagnal sam (295/295); preveril, da datoteke ni. | AGENTS.md: `mcp-server/` v strukturi projekta. |