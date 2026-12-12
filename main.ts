// EMBERLEDGER hand-in program (Node 22, standard library only).
// Copies this repository's game/ and screenshots/ into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json with the vendored make.fun library, so the
// judge reads exactly the game and screenshots shipped here.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoDir = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Empty the output's contents without touching the directory itself:
// in the grader /output is a mount owned by another user, so removing
// or chmod-ing it would fail; clearing what is inside is enough.
function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

clearOutputContents(outputDir);
copyTree(join(repoDir, "game"), join(outputDir, "game"));
copyTree(join(repoDir, "screenshots"), join(outputDir, "screenshots"));

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  const gameFiles = readdirSync(join(outputDir, "game")).length;
  const shotFiles = readdirSync(join(outputDir, "screenshots")).length;
  console.log(
    `emberledger: dossier.json written (${dossier.length} bytes, ` +
    `${gameFiles} game entries, ${shotFiles} screenshots)`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`emberledger: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
