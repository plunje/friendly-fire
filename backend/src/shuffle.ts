// Deterministische shuffle: zelfde seed → zelfde volgorde, dus verversen geeft dezelfde lijst.

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Permutatie van 0..n-1 */
export function shuffle(n: number, seed: string): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  const rand = rng(hashSeed(seed));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Zoals shuffle, maar nooit [0..n-1] (de juiste volgorde bij een vaste vraag) */
export function shuffleNotIdentity(n: number, seed: string): number[] {
  for (let attempt = 0; ; attempt++) {
    const order = shuffle(n, attempt === 0 ? seed : `${seed}#${attempt}`);
    if (order.some((v, i) => v !== i)) return order;
  }
}
