// Puur rekenwerk. Geen state.

export interface Score {
  positionPoints: number;
  speedBonus: number;
  total: number;
}

export const ZERO_SCORE: Score = { positionPoints: 0, speedBonus: 0, total: 0 };

/** Per element: 100 op de juiste plek, 50 één plek ernaast, anders 0 */
export function positionPoints(order: number[], correctOrder: number[]): number {
  let points = 0;
  for (let pos = 0; pos < order.length; pos++) {
    const distance = Math.abs(correctOrder.indexOf(order[pos]) - pos);
    if (distance === 0) points += 100;
    else if (distance === 1) points += 50;
  }
  return points;
}

/** Max 100, naar rato van de resterende tijd, maal het deel van de maximale plekpunten */
export function speedBonus(points: number, itemCount: number, startedAt: number, deadline: number, submittedAt: number): number {
  const duration = deadline - startedAt;
  if (duration <= 0 || points <= 0) return 0;
  const remaining = Math.min(1, Math.max(0, (deadline - submittedAt) / duration));
  return Math.round(100 * remaining * (points / (100 * itemCount)));
}

export function scoreAnswer(order: number[], correctOrder: number[], startedAt: number, deadline: number, submittedAt: number): Score {
  const pp = positionPoints(order, correctOrder);
  const bonus = speedBonus(pp, order.length, startedAt, deadline, submittedAt);
  return { positionPoints: pp, speedBonus: bonus, total: pp + bonus };
}

/** Groepsvolgorde: op gemiddelde plek, gelijkspel → volgorde in de config; null zonder antwoorden */
export function groupOrder(orders: number[][], itemCount: number): number[] | null {
  if (orders.length === 0) return null;
  const sum = new Array<number>(itemCount).fill(0);
  for (const order of orders) order.forEach((item, pos) => (sum[item] += pos));
  return Array.from({ length: itemCount }, (_, i) => i).sort((a, b) => sum[a] - sum[b] || a - b);
}

/** Gesorteerd op totaal, gelijke totalen delen een plaats: 1, 2, 2, 4 */
export function rankStandings<T extends { total: number }>(rows: T[]): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  return sorted.map((row) => ({ ...row, rank: 1 + sorted.filter((r) => r.total > row.total).length }));
}

/** Is order een permutatie van 0..n-1? */
export function isPermutation(order: unknown, n: number): order is number[] {
  if (!Array.isArray(order) || order.length !== n) return false;
  const seen = new Set<number>();
  for (const v of order) {
    if (!Number.isInteger(v) || v < 0 || v >= n || seen.has(v)) return false;
    seen.add(v);
  }
  return true;
}
