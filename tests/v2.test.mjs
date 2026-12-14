// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { skillEvidence, skillParts, skillScoreV2, skillsView } from "../js/matcher.js";
import { atsCheck, jobTitle, splitJobs } from "../js/ats.js";
import { SAMPLE_RESUME } from "../js/samples.js";
import { checkGenerated, describeIssues } from "../js/guard.js";

test("hallucination guard flags invented skills, numbers and first person", () => {
  const cv = "Analysed sales data for 120 stores using Python and SQL. Cut reporting time by 40%.";
  assert.equal(checkGenerated("Analysed sales data for 120 stores with Python, cutting reporting time by 40%", cv).ok, true);
  assert.equal(checkGenerated("Built reports (add a result, e.g. X% faster)", cv).ok, true); // placeholders are fine
  const bad = checkGenerated("I created reports using Python and Power BI, saving 15 hours", cv);
  assert.deepEqual(bad.issues.map((i) => `${i.type}:${i.text}`).sort(), ["number:15", "person:first person (I/my)", "skill:Power BI"]);
  assert.match(describeIssues(bad.issues), /Power BI.*isn't in your resume/);
});

const JD = "Requirements:\n- Python\n- SQL\n- Power BI\n- Google Analytics";

test("evidence: skills used in sentences vs only listed", () => {
  const cv = "EXPERIENCE\nAnalyst (2021 - Present)\n- Built Power BI dashboards with SQL\nSKILLS\nPython, SQL, Power BI, Excel";
  const { demonstrated, listed } = skillEvidence(cv);
  assert.ok(demonstrated.has("Power BI") && demonstrated.has("SQL"));
  assert.ok(listed.has("Python") && !listed.has("SQL"));
});

test("v2 skill score: listed-only and found-by-meaning earn half credit", () => {
  const cv = "EXPERIENCE\nAnalyst (2021 - Present)\n- Built Power BI dashboards with SQL\nSKILLS\nPython";
  const parts = skillParts(cv, JD);
  assert.equal(skillScoreV2(parts, { evidence: true, semT: null }), (1 + 1 + 0.5 + 0) / 4);
  assert.equal(skillScoreV2(parts, { evidence: false, semT: null }), 3 / 4);
  parts.find((p) => p.names[0] === "Google Analytics").semSim = 0.6; // e.g. "Tracked conversions in GA4"
  assert.equal(skillScoreV2(parts, { evidence: true, semT: 0.4 }), (1 + 1 + 0.5 + 0.5) / 4);
  assert.equal(skillScoreV2(parts, { evidence: true, semT: 0.7 }), (1 + 1 + 0.5) / 4);
  const view = skillsView(parts, { evidence: true, semT: 0.4 });
  const how = Object.fromEntries(view.matched.map((m) => [m.name, m.how]));
  assert.deepEqual(how, { Python: "listed", SQL: "shown", "Power BI": "shown", "Google Analytics": "similar" });
  assert.equal(view.missing.length, 0);
});

test("ATS check passes a clean resume and flags problems", () => {
  const good = atsCheck(SAMPLE_RESUME + "\n" + "Extra detail on projects and results. ".repeat(30) + "\n0300-0000101");
  assert.ok(good.checks.find((c) => c.id === "experience").ok);
  assert.ok(good.checks.find((c) => c.id === "education").ok);
  assert.ok(good.checks.find((c) => c.id === "dates").ok);
  const bad = atsCheck("🚀 My Journey ★ ★ ★\nI love data " + "word ".repeat(60));
  for (const id of ["email", "experience", "education", "dates", "symbols", "layout"]) {
    assert.equal(bad.checks.find((c) => c.id === id).ok, false, id);
  }
  assert.ok(bad.score < good.score);
});

test("several jobs: split on dashes and read titles", () => {
  const jd = (t) => `${t}\n` + "We need someone with experience in Python and SQL and dashboards. ".repeat(3);
  const jobs = splitJobs(`${jd("Data Analyst (Remote)")}\n---\n${jd("BI Developer - Lahore")}\n-----\nshort`);
  assert.equal(jobs.length, 2);
  assert.deepEqual(jobs.map(jobTitle), ["Data Analyst", "BI Developer"]);
});

test("writer prompts: bullet prompt carries the job and the bullet, summary avoids I/my", async () => {
  const { prompts } = await import("../js/writer.js");
  const m = prompts.bullet("Worked on reports", "Data Analyst", "SQL, Excel");
  assert.equal(m[0].role, "system");
  assert.match(m.at(-1).content, /Job: Data Analyst \(SQL, Excel\)\nBullet: Worked on reports/);
  assert.match(prompts.summary("cv", "Data Analyst", "jd")[0].content, /no pronouns/);
});
