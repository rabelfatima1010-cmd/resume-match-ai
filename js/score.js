// The match score, in one place, so the app and the evaluation use exactly the same logic.
import {
  compareSkills, extractSkills, extractRequirements, splitSentences, matchRequirements, overallScore,
  skillParts, skillScoreV2, skillsView, cosine,
} from "./matcher.js";

// Settings for v2 skill scoring. Chosen on the evaluation's DEV job only (see eval.html).
export const SKILL_CFG = { evidence: true, semT: 0.4 };

/**
 * Score a resume against a job description.
 * embed: async (texts) => vectors, or null to run without the AI model (skills only).
 * Returns the v2 score, the v1 score (for comparison) and the pieces the UI needs.
 */
export async function scoreMatch(resume, jd, embed = null, cfg = SKILL_CFG) {
  const skills = compareSkills(resume, jd);
  const parts = skillParts(resume, jd);
  const requirements = extractRequirements(jd);
  let reqResult = { rows: [], score: null };
  let reqVecs = null;
  if (embed && requirements.length) {
    const resumeLines = splitSentences(resume, 15).slice(0, 150);
    reqVecs = await embed(requirements);
    const resVecs = await embed(resumeLines);
    const resumeSkills = new Set(extractSkills(resume).map((s) => s.name));
    reqResult = matchRequirements(requirements, reqVecs, resumeLines, resVecs, resumeSkills);

    // Semantic skill matching: for skills not found by name, the closest resume sentence.
    const missing = parts.filter((p) => !p.demonstrated && !p.listed);
    if (missing.length && resumeLines.length) {
      const nameVecs = await embed(missing.map((p) => p.names.join(" or ")));
      missing.forEach((p, i) => {
        resVecs.forEach((v, j) => {
          const s = cosine(nameVecs[i], v);
          if (s > p.semSim) { p.semSim = s; p.semLine = resumeLines[j]; }
        });
      });
    }
  }
  // without the AI model there is no semantic matching
  const view = skillsView(parts, reqVecs ? cfg : { ...cfg, semT: null });
  return {
    score: overallScore(view.score, reqResult.score),
    v1: overallScore(skills.score, reqResult.score),
    skillsOnly: overallScore(skills.score, null),
    parts,
    skills: view, // v2 view: matched entries carry how = "shown" | "listed" | "similar"
    requirements,
    reqVecs,
    reqResult,
  };
}
