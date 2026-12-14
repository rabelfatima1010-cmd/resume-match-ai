// Pure matching logic (no browser APIs), so it can be unit-tested with Node.
import { SKILLS } from "./skills.js";

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// Pre-compile one regex per skill (aliases starting with "re:" are raw regex). Custom boundaries so "java" doesn't match
// "javascript" and "c++" / "node.js" still work.
const SKILL_PATTERNS = Object.entries(SKILLS).flatMap(([category, skills]) =>
  Object.entries(skills).map(([name, aliases]) => ({
    name,
    category,
    re: new RegExp(`(?<![a-z0-9+#.])(?:${aliases.map((a) => (a.startsWith("re:") ? a.slice(3) : escape(a))).join("|")})(?![a-z0-9+#]|\\.[a-z0-9])`, "i"),
  }))
);

/** Return the skills (name, category, position) found in a piece of text, in order of appearance. */
export function extractSkills(text) {
  const t = ` ${text.toLowerCase()} `;
  return SKILL_PATTERNS.map(({ name, category, re }) => {
    const m = re.exec(t);
    return m ? { name, category, index: m.index } : null;
  })
    .filter(Boolean)
    .sort((a, b) => a.index - b.index);
}

/** Split text into meaningful lines/sentences (bullets, sentences). */
export function splitSentences(text, minLength = 20) {
  return text
    .split(/\n|(?<=[.!?])\s+|•|·|▪|◦/)
    .map((s) => s.replace(/^(?:[\s\-*–—]+|\d{1,2}[.)]\s+)+/, "").trim())
    .filter((s) => s.length >= minLength);
}

/** Lines of the job description that state a requirement or responsibility. */
export function extractRequirements(jdText, max = 25) {
  const lines = splitSentences(jdText, 25);
  const keyword = /(experience|knowledge|skill|ability|proficien|familiar|understand|degree|build|develop|design|work with|responsib|must|should|required|preferred|strong|hands-on|years)/i;
  const picked = lines.filter((l) => keyword.test(l));
  return (picked.length >= 3 ? picked : lines).slice(0, max);
}

const OPTIONAL = /nice to have|nice-to-have|preferred|bonus|a plus|is a plus|good to have|optional/i;

/**
 * Turn the job description into skill "units". A unit is one skill, or alternatives
 * written as "X or Y" (either one satisfies it). Units on "nice to have" lines are optional.
 */
export function skillUnits(jdText) {
  const units = new Map(); // key -> unit
  let optionalSection = false;
  for (const line of jdText.split(/\n+/)) {
    if (OPTIONAL.test(line)) optionalSection = true;
    else if (/requirement|qualification|must|responsibilit/i.test(line)) optionalSection = false;
    const optional = optionalSection;

    const pieces = line.split(/\s+or\s+/i).map(extractSkills);
    const groups = pieces.flatMap((skills, i) =>
      skills.map((s, j) => {
        // last skill before an "or" + first skill after it are alternatives
        const isLast = j === skills.length - 1 && i < pieces.length - 1 && pieces[i + 1].length;
        return { skill: s, joinNext: Boolean(isLast) };
      })
    );
    for (let k = 0; k < groups.length; k++) {
      const alts = [groups[k].skill];
      while (groups[k].joinNext && k + 1 < groups.length) alts.push(groups[++k].skill);
      const names = [...new Set(alts.map((s) => s.name))];
      if (names.some((n) => [...units.values()].some((u) => u.names.includes(n)))) {
        // already listed: a required mention upgrades an optional one
        for (const u of units.values()) if (!optional && u.names.some((n) => names.includes(n))) u.optional = false;
        continue;
      }
      units.set(names.join("|"), { names, category: alts[0].category, optional });
    }
  }
  return [...units.values()];
}

/** Compare the resume's skills with the job's skill units. Optional units count half. */
export function compareSkills(resumeText, jdText) {
  const have = new Set(extractSkills(resumeText).map((s) => s.name));
  const units = skillUnits(jdText);
  const matched = [], missing = [], optionalMissing = [];
  let got = 0, total = 0;
  for (const u of units) {
    const weight = u.optional ? 0.5 : 1;
    total += weight;
    const hit = u.names.find((n) => have.has(n));
    if (hit) { got += weight; matched.push({ name: hit, category: u.category }); }
    else (u.optional ? optionalMissing : missing).push({ name: u.names.join(" or "), category: u.category });
  }
  return { matched, missing, optionalMissing, score: total ? got / total : null };
}

// ------------------------------------------------------------ smarter skills (v2)
const SKILLS_HEAD = /^(technical\s+|core\s+|key\s+)?(skills|competencies|tools|technologies|expertise)\b/i;
const OTHER_HEAD = /^(experience|work experience|professional experience|employment|work history|education|projects|certifications?|summary|profile|objective|languages|achievements|awards|interests|references)\b/i;

/**
 * Split a resume into skills that are *demonstrated* (used in experience/project sentences)
 * and skills that are only *listed* (skills section or comma-separated keyword lines).
 */
export function skillEvidence(text) {
  let inSkills = false;
  const body = [];
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (l.length < 40 && SKILLS_HEAD.test(l)) { inSkills = true; continue; }
    if (l.length < 40 && OTHER_HEAD.test(l)) inSkills = false;
    const keywordLine = extractSkills(l).length >= 4 && (l.match(/,/g) || []).length >= 3;
    if (!inSkills && !keywordLine) body.push(l);
  }
  const demonstrated = new Set(extractSkills(body.join("\n")).map((s) => s.name));
  const listed = new Set(extractSkills(text).map((s) => s.name).filter((n) => !demonstrated.has(n)));
  return { demonstrated, listed, body };
}

/**
 * Per-skill view of the job: for every skill unit, is it demonstrated, only listed, or absent?
 * semantic (optional): per unit, the best similarity between the skill name and a resume sentence,
 * used to catch skills written differently (e.g. "GA4" for "Google Analytics").
 */
export function skillParts(resumeText, jdText) {
  const { demonstrated, listed } = skillEvidence(resumeText);
  return skillUnits(jdText).map((u) => ({
    names: u.names,
    category: u.category,
    optional: u.optional,
    demonstrated: u.names.some((n) => demonstrated.has(n)),
    listed: u.names.some((n) => listed.has(n)),
    semSim: 0,
    semLine: "",
  }));
}

/**
 * Skill score from skill parts.
 *  evidence: a skill only listed (never used in a sentence) earns half credit
 *  semT:     a skill missing by name but similar in meaning to a resume line (>= semT) earns half credit
 */
export function skillScoreV2(parts, { evidence = true, semT = null } = {}) {
  let got = 0, total = 0;
  for (const p of parts) {
    const w = p.optional ? 0.5 : 1;
    total += w;
    if (p.demonstrated) got += w;
    else if (p.listed) got += evidence ? w * 0.5 : w;
    else if (semT !== null && p.semSim >= semT) got += w * 0.5;
  }
  return total ? got / total : null;
}

/**
 * What the UI shows: each job skill as shown in practice, only listed, found by meaning, or missing.
 * Keeps the {matched, missing, optionalMissing, score} shape the rest of the app uses.
 */
export function skillsView(parts, { evidence = true, semT = null } = {}) {
  const matched = [], missing = [], optionalMissing = [];
  for (const p of parts) {
    const name = p.names.join(" or ");
    if (p.demonstrated) matched.push({ name, category: p.category, how: "shown" });
    else if (p.listed) matched.push({ name, category: p.category, how: evidence ? "listed" : "shown" });
    else if (semT !== null && p.semSim >= semT) matched.push({ name, category: p.category, how: "similar", line: p.semLine });
    else (p.optional ? optionalMissing : missing).push({ name, category: p.category });
  }
  return { matched, missing, optionalMissing, score: skillScoreV2(parts, { evidence, semT }) };
}

/** Cosine similarity of two normalized vectors. */
export const cosine = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);

// all-MiniLM-L6-v2 similarity, tuned by hand on sample resumes: ~0.2 is unrelated,
// ~0.4 is the same topic, 0.5+ is a clear match.
const LOW = 0.2, HIGH = 0.5;
export const simToCoverage = (sim) => Math.min(1, Math.max(0, (sim - LOW) / (HIGH - LOW)));

/**
 * For each requirement, find the resume line that covers it best.
 * reqVecs/resVecs are normalized embedding vectors (arrays of numbers).
 */
export function matchRequirements(requirements, reqVecs, resumeLines, resVecs, resumeSkills = new Set()) {
  const rows = requirements.map((req, i) => {
    let best = -1, bestIdx = -1;
    resVecs.forEach((v, j) => {
      const s = cosine(reqVecs[i], v);
      if (s > best) { best = s; bestIdx = j; }
    });
    // If every skill a requirement names is on the resume, count it as covered
    // even when the wording differs a lot (the AI score alone can miss this).
    const units = skillUnits(req);
    const skillsCovered = units.length > 0 && units.every((u) => u.names.some((n) => resumeSkills.has(n)));
    const coverage = skillsCovered ? Math.max(0.8, simToCoverage(best)) : simToCoverage(best);
    const status = coverage >= 0.75 ? "covered" : coverage >= 0.4 ? "partial" : "missing";
    return { requirement: req, evidence: resumeLines[bestIdx] ?? "", similarity: best, coverage, skillsCovered, status };
  });
  const score = rows.length ? rows.reduce((s, r) => s + r.coverage, 0) / rows.length : null;
  return { rows, score };
}

/**
 * Heatmap: how relevant each resume line is to the job (best similarity to any requirement).
 * Returns "hot" | "warm" | "cold" per line vector.
 */
export function lineHeat(lineVecs, reqVecs) {
  return lineVecs.map((v) => {
    const best = reqVecs.reduce((m, r) => Math.max(m, cosine(v, r)), -1);
    return { similarity: best, level: best >= 0.42 ? "hot" : best >= 0.25 ? "warm" : "cold" };
  });
}

/** Combine the two scores into one 0-100 number. */
export function overallScore(skillScore, semanticScore) {
  const parts = [[skillScore, 0.6], [semanticScore, 0.4]].filter(([s]) => s !== null && s !== undefined);
  if (!parts.length) return 0;
  const weight = parts.reduce((w, [, wt]) => w + wt, 0);
  return Math.round((parts.reduce((sum, [s, wt]) => sum + s * wt, 0) / weight) * 100);
}

/** Practical, rule-based tips to improve the resume for this job. */
export function buildTips(resumeText, skills, reqRows = []) {
  const tips = [];
  if (skills.missing.length) {
    const names = skills.missing.slice(0, 5).map((s) => s.name).join(", ");
    tips.push(`If you know ${names}, mention them by name: recruiters and ATS filters search for exact keywords.`);
  }
  if (!skills.missing.length && skills.optionalMissing?.length) {
    tips.push(`You meet the required skills. Bonus points: ${skills.optionalMissing.slice(0, 3).map((s) => s.name).join(", ")} are listed as nice-to-have.`);
  }
  if (skills.missing.length >= 3) {
    tips.push(`Build a small project using ${skills.missing[0].name} and add it to your Projects section: it's the fastest way to close a skill gap.`);
  }
  const lines = splitSentences(resumeText);
  const withNumbers = lines.filter((l) => /\d/.test(l)).length;
  if (lines.length && withNumbers / lines.length < 0.2) {
    tips.push("Add numbers to your achievements (e.g. \"cut report time by 40%\", \"served 2,000 users\"). Quantified results stand out.");
  }
  const words = resumeText.trim().split(/\s+/).length;
  if (words < 200) tips.push(`Your resume is short (${words} words). Add detail on projects, tools used and results.`);
  if (words > 1100) tips.push(`Your resume is long (${words} words). Keep it to 1-2 pages and cut what isn't relevant to this job.`);
  if (!/@/.test(resumeText)) tips.push("Add your email address so recruiters can reach you.");
  if (!/linkedin\.com/i.test(resumeText)) tips.push("Add your LinkedIn profile URL.");
  if (!/github\.com|portfolio|behance|vercel\.app/i.test(resumeText)) tips.push("Add a link to your GitHub or portfolio to show real work.");
  const gaps = reqRows.filter((r) => r.status === "missing").slice(0, 2);
  gaps.forEach((g) => tips.push(`The job asks for: "${truncate(g.requirement, 90)}". Add a bullet showing how you've done this, if you have.`));
  if (!tips.length) tips.push("Strong match! Tailor your summary line to mention the job title and apply.");
  return tips;
}

const truncate = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
