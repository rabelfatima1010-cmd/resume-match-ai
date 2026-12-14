// How well does a score agree with human relevance labels?

/**
 * Pairwise agreement: over every pair of resumes for the SAME job whose human labels differ,
 * the share where the score orders them the same way as the humans. A score tie counts as half.
 * items: [{ group, label, score }]
 */
export function pairwiseAgreement(items) {
  let agree = 0, total = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.group !== b.group || a.label === b.label) continue;
      total++;
      const humans = Math.sign(a.label - b.label), system = Math.sign(a.score - b.score);
      agree += system === 0 ? 0.5 : system === humans ? 1 : 0;
    }
  }
  return total ? agree / total : null;
}

/** Ranks with ties averaged (1 = smallest). */
export function ranks(values) {
  const order = values.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]);
  const r = new Array(values.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
    for (let k = i; k <= j; k++) r[order[k][1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
}

/** Spearman rank correlation between two lists (-1 … 1). */
export function spearman(xs, ys) {
  const rx = ranks(xs), ry = ranks(ys);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const mx = mean(rx), my = mean(ry);
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < rx.length; i++) {
    num += (rx[i] - mx) * (ry[i] - my);
    dx += (rx[i] - mx) ** 2;
    dy += (ry[i] - my) ** 2;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0;
}

/** Average score for each human label (should rise with the label). */
export function meanByLabel(items) {
  const out = {};
  for (const l of [...new Set(items.map((x) => x.label))].sort()) {
    const s = items.filter((x) => x.label === l).map((x) => x.score);
    out[l] = s.reduce((a, b) => a + b, 0) / s.length;
  }
  return out;
}
