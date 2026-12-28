// De hele spelstand als één JSON-bestand. Eerst naar .tmp, dan hernoemen.

import fs from 'node:fs';
import path from 'node:path';
import type { GameState } from './game';
import type { PreRankings } from './types';

function dataDir(): string {
  return process.env.DATA_DIR ?? 'data';
}

function statePath(): string {
  return path.join(dataDir(), 'game-state.json');
}

export function loadState(): GameState | null {
  const file = statePath();
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as GameState;
  } catch (err) {
    const broken = path.join(dataDir(), 'game-state.broken.json');
    fs.renameSync(file, broken);
    console.warn(`\n!!! ${file} is onleesbaar (${(err as Error).message}). Verplaatst naar ${broken}; het spel begint opnieuw.\n`);
    return null;
  }
}

export function saveState(state: GameState): void {
  fs.mkdirSync(dataDir(), { recursive: true });
  const file = statePath();
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(state, null, 2));
  fs.renameSync(`${file}.tmp`, file);
}

// Vooraf-rankings: eigen bestand, zodat een reset of kapotte spelstand ze niet raakt.

function preRanksPath(): string {
  return path.join(dataDir(), 'pre-rankings.json');
}

export function loadPreRanks(): PreRankings {
  const file = preRanksPath();
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as PreRankings;
  } catch (err) {
    const broken = path.join(dataDir(), `pre-rankings.broken-${Date.now()}.json`);
    fs.renameSync(file, broken);
    console.warn(`
!!! ${file} is onleesbaar (${(err as Error).message}). Verplaatst naar ${broken}; vooraf-rankings beginnen leeg.
`);
    return {};
  }
}

export function savePreRanks(rankings: PreRankings): void {
  fs.mkdirSync(dataDir(), { recursive: true });
  const file = preRanksPath();
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(rankings, null, 2));
  fs.renameSync(`${file}.tmp`, file);
}
