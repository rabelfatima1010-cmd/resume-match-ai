// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { pairwiseAgreement, spearman, ranks, meanByLabel } from "../js/agreement.js";

test("pairwise agreement counts only same-job pairs with different labels", () => {
  const items = [
    { group: "a", label: 3, score: 90 }, { group: "a", label: 1, score: 40 }, { group: "a", label: 1, score: 95 },
    { group: "b", label: 0, score: 99 }, // different job: never compared with group a
  ];
  // pairs with different labels in group a: (3,1@40) agree, (3,1@95) disagree
  assert.equal(pairwiseAgreement(items), 0.5);
  assert.equal(pairwiseAgreement([{ group: "a", label: 2, score: 50 }, { group: "a", label: 1, score: 50 }]), 0.5); // tie = half
  assert.equal(pairwiseAgreement([{ group: "a", label: 1, score: 1 }]), null);
});

test("ranks average ties and spearman behaves", () => {
  assert.deepEqual(ranks([10, 20, 20, 30]), [1, 2.5, 2.5, 4]);
  assert.equal(spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1);
  assert.equal(spearman([1, 2, 3, 4], [40, 30, 20, 10]), -1);
});

test("mean score by label", () => {
  assert.deepEqual(meanByLabel([{ label: 1, score: 10 }, { label: 1, score: 30 }, { label: 3, score: 90 }]), { 1: 20, 3: 90 });
});
