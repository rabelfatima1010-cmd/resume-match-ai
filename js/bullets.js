// Bullet fixer: finds weak resume bullets and shows a stronger shape for each.
import { extractSkills } from "./matcher.js";

const WEAK_OPENERS = [
  "responsible for", "worked on", "worked with", "helped", "helped with", "assisted", "assisted with",
  "involved in", "duties included", "tasked with", "in charge of", "participated in", "handled", "did",
];
const STRONG_VERBS = new Set([
  "achieved", "analysed", "analyzed", "automated", "built", "boosted", "created", "cut", "delivered", "designed",
  "developed", "drove", "engineered", "established", "grew", "implemented", "improved", "increased", "launched",
  "led", "managed", "mentored", "optimised", "optimized", "organised", "organized", "presented", "reduced",
  "resolved", "saved", "shipped", "streamlined", "trained", "wrote", "cleaned", "deployed", "migrated", "won",
  "collaborated", "coordinated", "researched", "tested", "published", "negotiated", "scaled", "spearheaded",
]);

// Suggest a verb that fits what the bullet is about.
const VERB_HINTS = [
  [/report|dashboard|chart|visuali/i, "Built"], [/data|analys|analyz|insight/i, "Analyzed"],
  [/process|workflow|manual|automat/i, "Automated"], [/app|website|api|feature|system/i, "Developed"],
  [/sale|revenue|growth|campaign/i, "Increased"], [/test|bug|quality/i, "Improved"],
  [/team|intern|junior|mentor/i, "Led"], [/customer|client|support|user/i, "Resolved"],
];

const isVerb = (w) => Boolean(w) && (STRONG_VERBS.has(w) || /ed$/.test(w));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const IRREGULAR = {
  building: "built", writing: "wrote", making: "made", running: "ran", leading: "led", teaching: "taught",
  selling: "sold", bringing: "brought", buying: "bought", setting: "set up", doing: "completed",
  keeping: "kept", meeting: "met", sending: "sent", spending: "spent", taking: "took", giving: "gave",
};
/** "creating" -> "created", "planning" -> "planned", "building" -> "built". */
export function toPast(gerund) {
  if (IRREGULAR[gerund]) return IRREGULAR[gerund];
  const stem = gerund.slice(0, -3);
  return /([b-df-hj-np-tv-z])\1$/.test(stem) ? `${stem}ed` : stem.endsWith("e") ? `${stem}d` : `${stem}ed`;
}

const isBulletLike = (line) =>
  line.length >= 25 && line.length <= 300 && line.split(/\s+/).length >= 5 &&
  // skip comma lists like "Python, SQL, Pandas, Excel"
  !(extractSkills(line).length >= 4 && (line.match(/,/g) || []).length >= 3);

/** Return weak bullets with their issues and a suggested rewrite shape, weakest first. */
export function analyzeBullets(resumeText, max = 6) {
  const raw = resumeText.split("\n");
  const marker = /^\s*[-*•·▪◦–—]\s*/;
  // If the resume uses bullet markers, check only those lines (skips titles, dates, education).
  // Otherwise check longer sentence-like lines.
  const useMarked = raw.filter((l) => marker.test(l)).length >= 3;
  const lines = raw
    .filter((l) => (useMarked ? marker.test(l) : l.trim().split(/\s+/).length >= 8 && !/\|/.test(l)))
    .map((l) => l.replace(marker, "").trim());
  const results = [];
  for (const line of lines) {
    if (!isBulletLike(line)) continue;
    const lower = line.toLowerCase();
    const firstWord = lower.split(/\s+/)[0].replace(/[^a-z]/g, "");
    const opener = WEAK_OPENERS.find((w) => lower.startsWith(w + " "));
    // "Project name: trained a model..." already has its verb after the colon.
    const afterColon = lower.includes(":") ? lower.split(":")[1].trim().split(/\s+/)[0].replace(/[^a-z]/g, "") : "";
    const hasVerb = isVerb(firstWord) || isVerb(afterColon);
    const issues = [];
    if (opener) issues.push(`Starts with a weak phrase ("${opener}")`);
    else if (!hasVerb) issues.push("Doesn't start with an action verb");
    if (!/\d/.test(line)) issues.push("No number showing the result");
    if (line.split(/\s+/).length > 32) issues.push("Too long: keep bullets to 1–2 lines");
    if (/\b(was|were|been)\s+\w+ed\b/i.test(line)) issues.push("Passive voice");
    if (!issues.length) continue;

    let body = opener ? line.slice(opener.length).trim() : line;
    let verb = null;
    // "creating reports" -> "Created reports": keep the person's own verb, in past tense.
    const gerund = body.match(/^([a-z]+ing)\s+/i);
    if (gerund) {
      verb = toPast(gerund[1].toLowerCase());
      // "...and fixing errors" -> "...and fixed errors"
      body = body.slice(gerund[0].length).replace(/\b(and|,)\s+([a-z]+ing)\b/g, (_, sep, g) => `${sep} ${toPast(g)}`);
    }
    // "Budget tracker built with Excel" -> "Built a budget tracker with Excel"
    const thing = !verb && body.match(/^(.+?)\s+(built|created|developed|designed|made)\s+(with|using|in)\s+(.+)$/i);
    if (thing) {
      verb = thing[2].toLowerCase();
      body = `a ${thing[1].charAt(0).toLowerCase()}${thing[1].slice(1)} ${thing[3]} ${thing[4]}`;
    }
    verb ??= (VERB_HINTS.find(([re]) => re.test(line)) || [null, "Delivered"])[1];
    const needsVerb = opener || issues.includes("Doesn't start with an action verb");
    let suggestion = needsVerb ? `${cap(verb)} ${body.charAt(0).toLowerCase()}${body.slice(1)}` : line;
    suggestion = suggestion.replace(/[.\s]+$/, "");
    if (!/\d/.test(line)) suggestion += ", [add result: e.g. saving 5 hrs/week, +20% accuracy, 1,000 users]";
    results.push({ original: line, issues, suggestion });
  }
  return results.sort((a, b) => b.issues.length - a.issues.length).slice(0, max);
}
