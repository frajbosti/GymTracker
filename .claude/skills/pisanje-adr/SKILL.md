---
name: pisanje-adr
description: Uporabi, ko je treba zapisati arhitekturno odločitev (ADR) v GymTracker – npr. izbira knjižnice, način shranjevanja podatkov, nova končna točka, ki spremeni arhitekturo.
---

# Pisanje ADR

## Postopek

1. Preglej `docs/adr/` in določi naslednjo številko (zadnji je `0006-...`, naslednji `0007-...`).
2. Ime datoteke: `docs/adr/NNNN-kratek-opis-s-pomisljaji.md` (slovensko, brez šumnikov v imenu).
3. Uporabi predlogo `docs/adr/adr-template.md` (format MADR). Piši v slovenščini, kratko:
   - `# Naslov odločitve`
   - `## Kontekst in problem` – 2–3 stavki, zakaj je odločitev potrebna
   - `## Obravnavane alternative` – vsaj 2 možnosti
   - `## Sprejeta odločitev` – `Izbrana možnost: **"..."**, ker ...`
   - `### Posledice` – dobro / slabo
4. Če odločitev spremeni dokumentacijo (npr. novo končno točko), posodobi še `docs/04-arhitektura-in-tehnoloski-sklad.md`.
5. Obstoječih ADR ne spreminjaj; če nova odločitev nadomesti staro, to zapiši v novi ADR.