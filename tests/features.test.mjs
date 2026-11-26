// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeBullets, toPast } from "../js/bullets.js";
import { buildRoadmap } from "../js/roadmap.js";
import { lineHeat } from "../js/matcher.js";

const RESUME = `Ayesha Khan
Data Analyst Intern, RetailCo (2024 - 2025)
- Responsible for creating weekly sales reports for the management team
- Cleaned and analysed sales data for 120 stores using Python
- Worked on customer data with the marketing team every month
SKILLS
Python, Pandas, SQL, Excel, Git
BS Computer Science, University of the Punjab (2024)`;

test("bullet fixer flags weak bullets and suggests a stronger shape", () => {
  const out = analyzeBullets(RESUME);
  const originals = out.map((b) => b.original);
  assert.ok(originals.some((o) => o.startsWith("Responsible for")));
  assert.ok(originals.some((o) => o.startsWith("Worked on")));
  assert.ok(!originals.some((o) => o.startsWith("Cleaned")), "strong bullet with a number is fine");
  assert.ok(!originals.some((o) => o.startsWith("Data Analyst Intern")), "job title line is not a bullet");
  assert.ok(!originals.some((o) => o.startsWith("BS Computer")), "education line is not a bullet");

  const fix = out.find((b) => b.original.startsWith("Responsible for"));
  assert.match(fix.suggestion, /^Created weekly sales reports/);
  assert.match(fix.suggestion, /add result/);
  assert.ok(fix.issues.length >= 2);
});

test("keeps the person's own verb and respects 'Project: verb...' bullets", () => {
  assert.deepEqual(["creating", "updating", "building", "planning", "managing"].map(toPast),
    ["created", "updated", "built", "planned", "managed"]);
  const out = analyzeBullets([
    "- Worked on customer data with the marketing team",
    "- Churn model: trained a classifier (82% accuracy)",
    "- Cleaned data for 120 stores",
  ].join("\n"));
  assert.equal(out.length, 1);
  assert.match(out[0].suggestion, /^Analyzed customer data/);
  const [both] = analyzeBullets("- Responsible for updating the sales database and fixing data errors\n- x\n- y");
  assert.match(both.suggestion, /^Updated the sales database and fixed data errors/);
  const [proj] = analyzeBullets("- Personal budget tracker built with Excel and simple formulas\n- x\n- y");
  assert.match(proj.suggestion, /^Built a personal budget tracker with Excel and simple formulas/);
});

test("bullet fixer ignores skill lists", () => {
  assert.equal(analyzeBullets("- Python, SQL, Pandas, Excel, Git, Docker\n- a\n- b").length, 0);
});

test("roadmap orders required skills first and links free resources", () => {
  const plan = buildRoadmap([{ name: "Power BI or Tableau" }, { name: "AWS" }], [{ name: "Docker" }, { name: "Rust" }]);
  assert.deepEqual(plan.map((p) => p.skill), ["Power BI", "AWS", "Docker", "Rust"]);
  assert.deepEqual(plan.map((p) => p.week), [1, 2, 3, 4]);
  assert.equal(plan[2].optional, true);
  assert.match(plan[0].url, /learn\.microsoft\.com/);
  assert.match(plan[3].url, /youtube\.com\/results/); // fallback
});

test("heatmap levels", () => {
  const heat = lineHeat([[1, 0], [0.8, 0.6], [0, 1]], [[1, 0]]);
  assert.deepEqual(heat.map((h) => h.level), ["hot", "hot", "cold"]);
  assert.equal(lineHeat([[0.35, 0.937]], [[1, 0]])[0].level, "warm");
});
