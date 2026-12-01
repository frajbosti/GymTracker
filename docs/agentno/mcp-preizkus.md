# Preizkus MCP strežnika GitHub

- **Datum:** 1. 12. 2026
- **Orodje:** Claude Code (VS Code), model Sonnet 5.5
- **Strežnik:** `github` iz `.mcp.json` (`https://api.githubcopilot.com/mcp/`, tip `http`)
- **Avtentikacija:** fine-grained PAT samo za `frajbosti/GymTracker`, prebran iz okoljske spremenljivke `GITHUB_PERSONAL_ACCESS_TOKEN` (ni v repozitoriju)

## Poziv agentu

> Z GitHub MCP strežnikom za repozitorij frajbosti/GymTracker naštej zadnje 3 pull requeste (številka, naslov, stanje) in povej, ali je zadnji zagon CI na veji main uspel. Ničesar ne spreminjaj.

## Rezultat

Agent je uporabil MCP orodje `pull_request_read` in vrnil:

| Št. | Naslov | Stanje |
| --- | --- | --- |
| #8 | docs: README z značko, povezavo in opisom cevovoda | združen |
| #7 | test: namerna napaka linterja (preverjanje cevovoda) | združen |
| #6 | ci: Netlify proxy na backend in samodejna namestitev na Render | združen |

Preverjanja na zadnjem commitu PR #8: lint, test in build uspešni, deploy preskočen (teče samo ob pushu na `main`).

![Odgovor agenta z uporabo GitHub MCP](mcp-github-preizkus.png)
