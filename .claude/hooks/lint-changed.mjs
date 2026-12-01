// Hook: po vsakem urejanju datoteke zažene Biome lint samo na spremenjeni datoteki.
// Claude Code pošlje podatke o urejanju kot JSON na standardni vhod (stdin).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

// Preberemo celoten JSON s standardnega vhoda
let vhod = "";
for await (const kos of process.stdin) vhod += kos;
const pot = JSON.parse(vhod || "{}").tool_input?.file_path ?? "";

// Preverjamo samo TypeScript datoteke v frontend/src, backend/src in backend/prisma
if (!/(frontend|backend)[\\/](src|prisma)[\\/].*\.tsx?$/.test(pot) || !existsSync(pot)) {
  process.exit(0);
}

// Biome zaženemo neposredno z Node (deluje tudi s presledki in šumniki v poti)
const biome = "node_modules/@biomejs/biome/bin/biome";
const rezultat = spawnSync(process.execPath, [biome, "lint", "--write", pot], { encoding: "utf8" });

if (rezultat.status !== 0) {
  // Izhodna koda 2 = Claude dobi napake lintanja nazaj in jih mora popraviti
  process.stderr.write(`Biome lint je našel napake v ${pot}:\n${rezultat.stdout}${rezultat.stderr}`);
  process.exit(2);
}
process.exit(0);