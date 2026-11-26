// Run: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractSkills, compareSkills, extractRequirements, matchRequirements, overallScore, buildTips, simToCoverage,
} from "../js/matcher.js";

const names = (text) => extractSkills(text).map((s) => s.name);

test("finds skills with special characters and avoids partial-word matches", () => {
  const found = names("Built apps in JavaScript, Node.js and C++. Used CI/CD on GitHub.");
  for (const s of ["JavaScript", "Node.js", "C++", "CI/CD", "Git"]) assert.ok(found.includes(s), s);
  assert.ok(!found.includes("Java"), "java must not match inside javascript");
});

test("ignores common English phrases that look like skills", () => {
  const found = names("I excel at teamwork and the rest of the day I express ideas clearly.");
  assert.ok(!found.includes("Excel"));
  assert.ok(!found.includes("REST APIs"));
  assert.ok(!found.includes("Express"));
  assert.ok(found.includes("Teamwork"));
  assert.ok(names("Advanced Excel and Power BI dashboards").includes("Excel"));
});

test("compareSkills splits matched and missing", () => {
  const r = compareSkills("Python, SQL, Pandas", "Need Python, SQL and Docker on AWS");
  assert.deepEqual(r.matched.map((s) => s.name).sort(), ["Python", "SQL"]);
  assert.deepEqual(r.missing.map((s) => s.name).sort(), ["AWS", "Docker"]);
  assert.equal(r.score, 0.5);
});

test("'X or Y' counts once and either satisfies it", () => {
  const jd = "Build dashboards in Power BI or Tableau\nStrong SQL";
  const r = compareSkills("Tableau and SQL expert", jd);
  assert.deepEqual(r.matched.map((s) => s.name), ["Tableau", "SQL"]);
  assert.equal(r.missing.length, 0);
  assert.equal(r.score, 1);
  assert.equal(compareSkills("SQL only", jd).missing[0].name, "Power BI or Tableau");
});

test("nice-to-have skills are optional and count half", () => {
  const jd = "Requirements:\n- Python\n- SQL\nNice to have: Docker";
  const r = compareSkills("Python and SQL", jd);
  assert.equal(r.missing.length, 0);
  assert.deepEqual(r.optionalMissing.map((s) => s.name), ["Docker"]);
  assert.equal(r.score, 2 / 2.5);
});

test("a requirement whose skills are all on the resume counts as covered", () => {
  const { rows } = matchRequirements(["Strong SQL and Python skills"], [[1, 0]], ["unrelated"], [[0, 1]], new Set(["SQL", "Python"]));
  assert.equal(rows[0].status, "covered");
});

test("extractRequirements picks requirement lines", () => {
  const jd = `About us: we are a fast growing startup in Lahore.
- 2+ years of experience with Python
- Strong knowledge of SQL databases
- Ability to build dashboards in Power BI
Free lunch on Fridays and a nice office.`;
  const reqs = extractRequirements(jd);
  assert.equal(reqs.length, 3);
  assert.ok(reqs[0].startsWith("2+ years"));
});

test("matchRequirements picks the best resume line and scores it", () => {
  const reqVecs = [[1, 0], [0, 1]];
  const resVecs = [[0.8, 0.6], [0.1, 0.995]];
  const { rows, score } = matchRequirements(["A", "B"], reqVecs, ["line1", "line2"], resVecs);
  assert.equal(rows[0].evidence, "line1");
  assert.equal(rows[1].evidence, "line2");
  assert.equal(rows[1].status, "covered");
  assert.ok(score > 0.9);
});

test("score helpers", () => {
  assert.equal(simToCoverage(0.1), 0);
  assert.equal(simToCoverage(0.9), 1);
  assert.equal(overallScore(0.5, 1), 70);
  assert.equal(overallScore(0.5, null), 50);
  assert.equal(overallScore(null, null), 0);
});

test("tips mention missing skills and missing contact links", () => {
  const skills = compareSkills("Python developer", "Python, Docker, AWS, Kubernetes");
  const tips = buildTips("Python developer who builds things", skills).join(" ");
  assert.match(tips, /Docker/);
  assert.match(tips, /LinkedIn/);
  assert.match(tips, /email/);
});
