// ATS check: can an Applicant Tracking System read this resume? Rule-based and explainable.
// Each check: { id, ok, label, fix } plus an overall 0-100 readiness score.

const has = (re, text) => re.test(text);
const SECTION = (words) => new RegExp(`^\\s*(${words})\\b[\\s:]*$`, "im");

export function atsCheck(text) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const longLines = lines.filter((l) => l.split(/\s+/).length > 45).length;
  const odd = (text.match(/[★☆●◆■□▪►✓✔✗✘☎✉➤➢◉○♦❖⦿•]{1}/gu) || []).filter((c) => c !== "•").length;
  const emoji = (text.match(/\p{Extended_Pictographic}/gu) || []).length;

  const checks = [
    {
      id: "email", ok: has(/[\w.+-]+@[\w-]+\.[\w.-]+/, text),
      label: "Email address", fix: "Add your email at the top. ATS systems use it to create your candidate profile.",
    },
    {
      id: "phone", ok: has(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,4}\)?[\s-]?)\d{3}[\s-]?\d{3,4}/, text),
      label: "Phone number", fix: "Add a phone number in plain text (e.g. +92 300 1234567).",
    },
    {
      id: "experience", ok: has(SECTION("experience|work experience|professional experience|employment( history)?|work history|internships?"), text),
      label: "\"Experience\" section heading", fix: "Use a standard heading like EXPERIENCE. Creative headings (\"My Journey\") confuse parsers.",
    },
    {
      id: "education", ok: has(SECTION("education|academic background|qualifications"), text),
      label: "\"Education\" section heading", fix: "Add an EDUCATION section with degree, institution and year.",
    },
    {
      id: "skills", ok: has(SECTION("(technical |core |key )?skills|competencies|tools|technologies"), text),
      label: "\"Skills\" section heading", fix: "Add a SKILLS section so keyword filters find your tools quickly.",
    },
    {
      id: "dates", ok: has(/\b(19|20)\d{2}\s*(-|–|—|to)\s*((19|20)\d{2}|present|current|now)\b/i, text),
      label: "Dates on your roles", fix: "Add date ranges like \"Jan 2023 – Present\" so ATS can calculate your experience.",
    },
    {
      id: "length", ok: words >= 250 && words <= 1000,
      label: `Length (${words} words)`, fix: words < 250 ? "Under 250 words looks thin: add results, tools and projects." : "Over 1,000 words: trim to 1–2 pages of relevant content.",
    },
    {
      id: "symbols", ok: odd + emoji <= 2,
      label: "Plain characters (no icons or emoji)", fix: `Found ${odd + emoji} icons/emoji. ATS often drops them or garbles the text around them. Use plain text and simple bullets.`,
    },
    {
      id: "layout", ok: longLines === 0,
      label: "Single-column layout", fix: "Some lines are very long, which usually means two columns or a table were merged when the text was read. Use a single-column layout.",
    },
  ];
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  return { score, checks };
}

/** First meaningful line of a job description, used as its title. */
export const jobTitle = (jd) =>
  (jd.split("\n").map((l) => l.trim()).find((l) => l.length > 3 && l.length <= 70) || "Job")
    .replace(/\s+[-–|]\s.*$|:.*$/, "").replace(/\s*\(.*\)\s*$/, "").trim().slice(0, 60);

/** Split pasted text into several job descriptions, separated by a line of dashes. */
export const splitJobs = (text) => text.split(/^\s*-{3,}\s*$/m).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 20);
