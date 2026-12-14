// Ranking-quality metrics (standard information-retrieval measures).
// `ranked` is a list of relevance labels in the order a system ranked the candidates.

/** Discounted cumulative gain: relevant candidates near the top count most. */
export function dcg(ranked, k = ranked.length) {
  return ranked.slice(0, k).reduce((sum, rel, i) => sum + (2 ** rel - 1) / Math.log2(i + 2), 0);
}

/** NDCG@k: DCG divided by the best possible DCG. 1.0 = perfect order. */
export function ndcg(ranked, k = 10) {
  const ideal = dcg([...ranked].sort((a, b) => b - a), k);
  return ideal ? dcg(ranked, k) / ideal : 0;
}

/** Share of the top k that are good fits (label >= 2). */
export const precisionAt = (ranked, k = 3) => ranked.slice(0, k).filter((r) => r >= 2).length / k;

/** 1 if the #1 candidate is a strong fit (label 3). */
export const top1 = (ranked) => (ranked[0] === 3 ? 1 : 0);

/**
 * Order items by score (high first). Ties are broken by name so every system is treated the same way.
 * items: [{ key, score }] -> keys in ranked order
 */
export const rankKeys = (items) =>
  [...items].sort((a, b) => b.score - a.score || a.key.localeCompare(b.key)).map((x) => x.key);

/** Small seeded random generator, so the random baseline is reproducible. */
export function seeded(seed = 42) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 2 ** 32);
}

/** Expected metric value of a random ranking (average over many shuffles). */
export function randomBaseline(labels, metric, runs = 500, seed = 42) {
  const rand = seeded(seed);
  let total = 0;
  for (let n = 0; n < runs; n++) {
    const a = [...labels];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    total += metric(a);
  }
  return total / runs;
}
