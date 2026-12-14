// Hallucination guard for AI-written resume text: flags anything the model added that the
// candidate's resume doesn't support. Pure functions, unit-tested.
import { extractSkills } from "./matcher.js";

const PLACEHOLDER = /\[[^\]]*\]|\((add|e\.g\.)[^)]*\)/gi; // our own "[add result]" / "(add a result, e.g. X%)"
const numbersIn = (s) => (s.replace(PLACEHOLDER, "").match(/\d+(?:[.,]\d+)?/g) || []).map((n) => n.replace(/,/g, ""));

/**
 * Check AI output against the resume.
 * Returns { ok, issues: [{ type, text }] }:
 *   skill   a tool/skill the resume never mentions (e.g. copied from the job description)
 *   number  a number that isn't in the resume (invented results)
 *   person  first-person "I/my" (resumes are written without it)
 */
export function checkGenerated(output, resumeText, { allowFirstPerson = false } = {}) {
  const issues = [];
  const resumeSkills = new Set(extractSkills(resumeText).map((s) => s.name));
  for (const s of extractSkills(output.replace(PLACEHOLDER, ""))) {
    if (!resumeSkills.has(s.name)) issues.push({ type: "skill", text: s.name });
  }
  const resumeNumbers = new Set(numbersIn(resumeText));
  for (const n of numbersIn(output)) {
    if (!resumeNumbers.has(n)) issues.push({ type: "number", text: n });
  }
  if (!allowFirstPerson && /\b(I|I'm|I've|my|me)\b/.test(output)) issues.push({ type: "person", text: "first person (I/my)" });
  return { ok: issues.length === 0, issues };
}

/** Plain-English warning for the UI. */
export function describeIssues(issues) {
  const skills = issues.filter((i) => i.type === "skill").map((i) => i.text);
  const nums = issues.filter((i) => i.type === "number").map((i) => i.text);
  const parts = [];
  if (skills.length) parts.push(`mentions ${skills.join(", ")}, which isn't in your resume`);
  if (nums.length) parts.push(`uses number${nums.length > 1 ? "s" : ""} ${nums.join(", ")} that ${nums.length > 1 ? "aren't" : "isn't"} in your resume`);
  if (issues.some((i) => i.type === "person")) parts.push(`uses "I/my"`);
  return parts.length ? `⚠️ The AI ${parts.join("; ")}. Only keep it if it's true.` : "";
}
