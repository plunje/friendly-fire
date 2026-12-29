// Vooraf-rankings: invoer opschonen, tellen, exporteren als JSON en CSV.

import type { PreRankAnonEntry, PreRankEntry, PreRankExport, PreRankSummaryRow, PreRankings, QuestionTarget, RankMode } from './types';

/** Zoveel moet je er bij 'selection' minstens ranken */
export const MIN_PRERANK = 3;
export const MAX_NOTE = 280;

interface Named {
  id: string;
  name: string;
}

interface QuestionInfo {
  id: string;
  text: string;
  subtitle?: string;
  target?: QuestionTarget;
  options?: string[];
}

/** Waaruit deelnemers bij een vraag kiezen: `options`, anders alle spelers of stellen */
export function optionsOf(q: Pick<QuestionInfo, 'target' | 'options'>, players: Named[], couples: Named[]): string[] {
  return q.options ?? (q.target === 'couples' ? couples : players).map((x) => x.id);
}

/**
 * Controleer een ingezonden ranking. Geeft null bij ongeldige invoer.
 * Bij 'all' zijn alle opties verplicht, bij 'selection' minstens 3; een lege order betekent wissen.
 * allowedIds: de opties van deze vraag.
 */
export function cleanPreRank(
  body: unknown,
  allowedIds: string[],
  questionIds: string[],
  mode: RankMode = 'selection'
): { questionId: string; order: string[]; notes: Record<string, string> } | null {
  if (!body || typeof body !== 'object') return null;
  const { questionId, order, notes } = body as Record<string, unknown>;
  if (typeof questionId !== 'string' || !questionIds.includes(questionId)) return null;
  if (!Array.isArray(order) || !order.every((id) => typeof id === 'string' && allowedIds.includes(id))) return null;
  if (new Set(order).size !== order.length) return null;
  const required = mode === 'all' ? allowedIds.length : MIN_PRERANK;
  if (order.length > 0 && order.length < required) return null;
  const clean: Record<string, string> = {};
  if (notes !== undefined && notes !== null) {
    if (typeof notes !== 'object' || Array.isArray(notes)) return null;
    for (const [id, text] of Object.entries(notes as Record<string, unknown>)) {
      if (!order.includes(id)) return null;
      if (typeof text !== 'string') return null;
      const t = text.trim().slice(0, MAX_NOTE);
      if (t) clean[id] = t;
    }
  }
  return { questionId, order: order as string[], notes: clean };
}

/**
 * speler-id → aantal ingevulde vragen. Bij 'all' telt een vraag pas mee als alle opties gerankt zijn; kortere rankings,
 * van vóór het omzetten van RANK_MODE, blijven wel bewaard en staan in de overzichten.
 */
export function countFilled(
  rankings: PreRankings,
  playerIds: string[],
  questions: { id: string; options: string[] }[],
  mode: RankMode = 'selection'
): Record<string, number> {
  const filled = (order: string[] = [], options: string[]) => (mode === 'all' ? options.every((o) => order.includes(o)) : order.length > 0);
  return Object.fromEntries(playerIds.map((id) => [id, questions.filter((q) => filled(rankings[id]?.[q.id]?.order, q.options)).length]));
}

/** Eigen entries voor vragen in de config */
export function ownPreRanks(rankings: PreRankings, playerId: string, questionIds: string[]): Record<string, PreRankEntry> {
  const own = rankings[playerId] ?? {};
  return Object.fromEntries(Object.entries(own).filter(([q]) => questionIds.includes(q)));
}

// ---------- anoniem overzicht ----------
// De organisatie ziet per vraag alles bij elkaar, nooit wie wat invulde: geen namen, geen tijden, en de
// inzendingen in een volgorde die niets over de invuller zegt. Op de server blijft het per deelnemer staan.

/** Alle vragen: eerst die in de config, op volgorde; dan onbekende vraag-id's uit het bestand */
function allQuestions(rankings: PreRankings, questions: QuestionInfo[]) {
  const known = questions.map((q, i) => ({
    nr: (i + 1) as number | null,
    id: q.id,
    text: q.text,
    subtitle: q.subtitle,
    target: (q.target ?? 'players') as QuestionTarget | null
  }));
  const extra = new Set<string>();
  for (const byQ of Object.values(rankings)) for (const q of Object.keys(byQ)) if (!questions.some((k) => k.id === q)) extra.add(q);
  return [...known, ...[...extra].sort().map((id) => ({ nr: null, id, text: '', subtitle: undefined, target: null }))];
}

const byText = (a: string, b: string) => a.localeCompare(b, 'nl');

/** Inzendingen voor één vraag, zonder invuller en tijd, gesorteerd op inhoud */
function anonymousEntries(rankings: PreRankings, qid: string): PreRankAnonEntry[] {
  return Object.values(rankings)
    .map((byQ) => byQ[qid])
    .filter((e): e is PreRankEntry => Boolean(e?.order.length))
    .map((e) => ({ order: e.order, notes: e.notes }))
    .sort((a, b) => byText(a.order.join(','), b.order.join(',')) || byText(JSON.stringify(a.notes), JSON.stringify(b.notes)));
}

/** Per gerankte persoon: hoe vaak, gemiddelde plek, plekken, opmerkingen (alfabetisch, zonder naam) */
function summarize(entries: PreRankAnonEntry[]): PreRankSummaryRow[] {
  const stats = new Map<string, { places: number[]; notes: string[] }>();
  for (const e of entries) {
    e.order.forEach((id, i) => {
      const s = stats.get(id) ?? { places: [], notes: [] };
      s.places.push(i + 1);
      if (e.notes[id]) s.notes.push(e.notes[id]);
      stats.set(id, s);
    });
  }
  return [...stats.entries()]
    .map(([playerId, s]) => ({
      playerId,
      count: s.places.length,
      avg: s.places.reduce((a, b) => a + b, 0) / s.places.length,
      places: [...s.places].sort((a, b) => a - b),
      notes: [...s.notes].sort(byText)
    }))
    .sort((a, b) => b.count - a.count || a.avg - b.avg);
}

export function exportJson(
  rankings: PreRankings,
  players: Named[],
  questions: QuestionInfo[],
  now: number,
  couples: Named[] = [],
  mode: RankMode = 'selection'
): PreRankExport {
  return {
    exportedAt: now,
    players: players.map((p) => ({ id: p.id, name: p.name })),
    couples: couples.map((c) => ({ id: c.id, name: c.name })),
    filled: countFilled(
      rankings,
      players.map((p) => p.id),
      questions.map((q) => ({ id: q.id, options: optionsOf(q, players, couples) })),
      mode
    ),
    questions: allQuestions(rankings, questions).map((q) => {
      const entries = anonymousEntries(rankings, q.id);
      return { ...q, submissions: entries.length, entries, summary: summarize(entries) };
    })
  };
}

// ---------- CSV ----------

const cell = (v: string | number): string => {
  const s = String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const line = (values: (string | number)[]) => values.map(cell).join(';');
const csv = (rows: (string | number)[][]) => '﻿' + rows.map(line).join('\r\n') + '\r\n';

/** Eén regel per gerankte persoon of stel per inzending; inzending = volgnummer binnen de vraag, zegt niets over wie */
export function rowsCsv(rankings: PreRankings, ranked: Named[], questions: QuestionInfo[]): string {
  const name = (id: string) => ranked.find((p) => p.id === id)?.name ?? id;
  const rows: (string | number)[][] = [['vraag_nr', 'vraag_id', 'vraag', 'inzending', 'plek', 'gerankt', 'opmerking']];
  for (const q of allQuestions(rankings, questions)) {
    anonymousEntries(rankings, q.id).forEach((e, n) => {
      e.order.forEach((id, i) => rows.push([q.nr ?? '', q.id, q.text, n + 1, i + 1, name(id), e.notes[id] ?? '']));
    });
  }
  return csv(rows);
}

export function summaryCsv(rankings: PreRankings, ranked: Named[], questions: QuestionInfo[]): string {
  const name = (id: string) => ranked.find((p) => p.id === id)?.name ?? id;
  const rows: (string | number)[][] = [
    ['vraag_nr', 'vraag', 'inzendingen', 'gerankt', 'aantal_keer', 'gemiddelde_plek', 'plekken', 'opmerkingen']
  ];
  for (const q of allQuestions(rankings, questions)) {
    const entries = anonymousEntries(rankings, q.id);
    for (const r of summarize(entries)) {
      rows.push([
        q.nr ?? '',
        q.text || q.id,
        entries.length,
        name(r.playerId),
        r.count,
        r.avg.toFixed(1).replace('.', ','),
        r.places.join(', '),
        r.notes.join(' | ')
      ]);
    }
  }
  return csv(rows);
}
