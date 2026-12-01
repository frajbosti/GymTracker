# Dnevnik dela z agentom – 002 iskanje in filtriranje vaj

Orodje: Claude Code (VS Code), model Sonnet 5.5, način Auto.
Specifikacija: `docs/specs/002-filtriranje-vaj/` (spec.md ročno, plan.md in tasks.md agent).

| # | Korak | Kaj je agent naredil | Moj poseg / popravek | Kaj sem dodal v AGENTS.md ali skill |
| --- | --- | --- | --- | --- |
| 1 | plan.md | Pripravil načrt z API filtri, obrazcem in tabelo tveganj (npr. `%` in `_` v Prisma `contains`, obstoječi testi z `toHaveBeenCalledTimes`). | Odločil sem, da obrazec Add exercise filtrira v brskalniku nad naloženim katalogom; API filtri so pokriti z integracijskimi testi (uporabni za MCP). | – |
| 2 | tasks.md | Razdelil načrt na 7 nalog (backend, frontend, dokumentacija, preverjanje). | Brez posega. | – |
| 3 | naloge 1–2 (backend) | Skill `nova-api-koncna-tocka`; Zod `strictObject`, filtri v `findMany`, 12 novih integracijskih testov. Test `search=%` je razkril tveganje iz načrta; agent je sam dodal izogibanje znakov `%`, `_` in `\`. Po padcu `typecheck` sam popravil tip v testu. 295/295 integracijskih testov. | Brez posega (pregledal diff). | – |
| 4 | naloga 3 | Skill `nova-komponenta` (le del za teste, ker gre za čisto logiko brez UI); `filterExercises`, `filterOptions`, 8 enotskih testov. | Brez posega. | – |
| 5 | naloga 4 | Filtri v `TargetsForm`, brez novega CSS in zahtevkov; izbrana vaja ostane v seznamu. 18/18 obstoječih testov nespremenjenih. Sam opozoril, da obrazca v brskalniku ni preveril. | Ročni pregled v brskalniku: iskanje (`sq` → Squat), prazen rezultat, »Clear filters« – pravilno. Posnetki v `docs/agentno/slike/`. | – |
| 6 | naloga 5 | 8 novih komponentnih testov (tudi: filtriranje ne sproži novih `fetch`); 26/26. | Brez posega. | – |
| 7 | naloge 6–7 | Posodobil `docs/02` in `docs/04`; lint, typecheck, test, test:integration uspešni, brez popravkov. | CI preverim po pushu. | – |