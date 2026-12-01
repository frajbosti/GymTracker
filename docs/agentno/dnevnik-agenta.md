# Dnevnik dela z agentom – 001 tedenska pogostost

Orodje: Claude Code (VS Code), model Sonnet 5.5.

| # | Korak | Kaj je agent naredil | Moj poseg / popravek | Kaj sem dodal v AGENTS.md ali skill |
| --- | --- | --- | --- | --- |
| 1 | plan.md | Pripravil načrt; sam ugotovil, da mora biti `/summary` registriran pred `/:exerciseId`. | Načrt je vseboval nepotrebno transakcijo `RepeatableRead`; zahteval sem preprostejšo rešitev (dve navadni poizvedbi). | AGENTS.md, Konvencije: »Izberi najpreprostejšo rešitev, ki izpolni spec; brez transakcij in optimizacij, ki jih spec ne zahteva.« |
