# Dnevnik dela z agentom – 001 tedenska pogostost

Orodje: Claude Code (VS Code), model Sonnet 5.5.

| # | Korak | Kaj je agent naredil | Moj poseg / popravek | Kaj sem dodal v AGENTS.md ali skill |
| --- | --- | --- | --- | --- |
| 1 | plan.md | Pripravil načrt; sam ugotovil, da mora biti `/summary` registriran pred `/:exerciseId`. | Načrt je vseboval nepotrebno transakcijo `RepeatableRead`; zahteval sem preprostejšo rešitev (dve navadni poizvedbi). | AGENTS.md, Konvencije: »Izberi najpreprostejšo rešitev, ki izpolni spec; brez transakcij in optimizacij, ki jih spec ne zahteva.« |
| 2 | tasks.md | Razdelil načrt na 9 nalog (backend, frontend, dokumentacija, preverjanje). | Brez posega. | – |
| 3 | naloge 1–4 (backend) | Uporabil skill `nova-api-koncna-tocka`; `training-weeks.ts`, `progress-summary.ts`, registracija v `app.ts`; 4 enotski + 11 integracijskih testov; lint, typecheck, testi zeleni. | Brez posega (pregledal kodo). | – |
| 4 | naloge 5–7 (frontend) | Uporabil skill `nova-komponenta`; `TrainingSummary.tsx` s 6 testi, vključitev v stran Progress; 247/247 testov. Sam opozoril, da strani v brskalniku ni preveril. | Ročni pregled v brskalniku: prazno stanje in podatki (1 trening v tednu 30. 11. 2026) – pravilno. Posnetka v `docs/agentno/`. | – |
