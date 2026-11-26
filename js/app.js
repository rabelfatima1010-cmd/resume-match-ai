// ResumeMatch AI: the page logic. Everything runs in the browser; nothing is uploaded.
import {
  compareSkills, extractSkills, extractRequirements, splitSentences, matchRequirements, overallScore, buildTips,
} from "./matcher.js";
import { SAMPLE_RESUME, SAMPLE_JD } from "./samples.js";

// ✏️ Change these to your own details.
const AUTHOR = {
  name: "Rabel Fatima",
  profile: "https://github.com/rabelfatima1010-cmd", // swap for your LinkedIn URL if you like
  source: "https://github.com/rabelfatima1010-cmd/resume-match-ai",
};

const TRANSFORMERS_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/+esm";
const PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs";
const PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs";
const MODEL = "Xenova/all-MiniLM-L6-v2";

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

$("author").textContent = AUTHOR.name;
$("author").href = AUTHOR.profile;
$("source").href = AUTHOR.source;

// ------------------------------------------------------------ AI model
let extractor = null;
const modelReady = (async () => {
  const status = $("model-status");
  try {
    const { pipeline } = await import(TRANSFORMERS_URL);
    extractor = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
    status.className = "status ready";
    status.querySelector(".text").textContent = "AI model ready · running on your device";
  } catch (err) {
    console.error(err);
    status.className = "status failed";
    status.querySelector(".text").textContent = "AI model couldn't load: using skill matching only";
  }
})();

async function embed(texts) {
  const out = await extractor(texts, { pooling: "mean", normalize: true });
  return out.tolist();
}

// ----------------------------------------------------------- inputs
const countWords = (el, out) => {
  const n = el.value.trim() ? el.value.trim().split(/\s+/).length : 0;
  $(out).textContent = `${n} words`;
};
$("resume").addEventListener("input", () => countWords($("resume"), "resume-count"));
$("jd").addEventListener("input", () => countWords($("jd"), "jd-count"));

$("sample").addEventListener("click", () => {
  $("resume").value = SAMPLE_RESUME;
  $("jd").value = SAMPLE_JD;
  countWords($("resume"), "resume-count");
  countWords($("jd"), "jd-count");
  analyze();
});

$("resume-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  showError("");
  try {
    $("resume").value = file.name.toLowerCase().endsWith(".pdf") ? await readPdf(file) : await file.text();
    countWords($("resume"), "resume-count");
  } catch (err) {
    console.error(err);
    showError("Couldn't read that PDF. Please copy and paste the text instead.");
  }
  e.target.value = "";
});

async function readPdf(file) {
  const pdfjs = await import(PDFJS_URL);
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    let text = "", lastY = null;
    for (const item of content.items) {
      const y = item.transform?.[5];
      if (lastY !== null && Math.abs(y - lastY) > 2) text += "\n";
      text += item.str + (item.hasEOL ? "\n" : "");
      lastY = y;
    }
    pages.push(text);
  }
  const text = pages.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!text) throw new Error("No text found (scanned PDF?)");
  return text;
}

function showError(msg) {
  $("error").textContent = msg;
  $("error").hidden = !msg;
}

// --------------------------------------------------------- analysis
$("check").addEventListener("click", analyze);

async function analyze() {
  const resume = $("resume").value.trim();
  const jd = $("jd").value.trim();
  if (resume.split(/\s+/).length < 30 || jd.split(/\s+/).length < 20) {
    showError("Please paste a full resume and a full job description first.");
    return;
  }
  showError("");
  const btn = $("check");
  btn.disabled = true;
  btn.textContent = extractor ? "Analysing…" : "Waiting for AI model…";

  try {
    const skills = compareSkills(resume, jd);
    const requirements = extractRequirements(jd);
    let reqResult = { rows: [], score: null };

    await modelReady;
    if (extractor && requirements.length) {
      btn.textContent = "Analysing…";
      const resumeLines = splitSentences(resume, 15).slice(0, 150);
      const vecs = await embed([...requirements, ...resumeLines]);
      const resumeSkills = new Set(extractSkills(resume).map((s) => s.name));
      reqResult = matchRequirements(requirements, vecs.slice(0, requirements.length), resumeLines,
        vecs.slice(requirements.length), resumeSkills);
    }

    render({
      score: overallScore(skills.score, reqResult.score),
      skills,
      reqResult,
      tips: buildTips(resume, skills, reqResult.rows),
    });
  } catch (err) {
    console.error(err);
    showError("Something went wrong while analysing. Please try again.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Check match";
  }
}

// ----------------------------------------------------------- render
function render({ score, skills, reqResult, tips }) {
  $("results").hidden = false;
  const color = score >= 75 ? "var(--good)" : score >= 55 ? "var(--mid)" : "var(--bad)";
  const ring = $("ring");
  ring.style.setProperty("--c", color);
  animateNumber(score, (v) => { $("score").textContent = v; ring.style.setProperty("--p", v); });

  const [verdict, note] =
    score >= 75 ? ["Strong match 🎉", "Your resume fits this job well. Polish the gaps below and apply."]
    : score >= 55 ? ["Good match, with gaps", "You meet many requirements. Fix the missing items to stand out."]
    : ["Needs work for this job", "Important requirements are missing. Use the tips below before applying."];
  $("verdict").textContent = verdict;
  $("verdict-note").textContent = note;

  setBar("skills", skills.score);
  setBar("ai", reqResult.score);

  $("matched").innerHTML = chips(skills.matched, "ok", "No matching skills detected yet.");
  $("missing").innerHTML = chips(skills.missing, "no", "No required skills missing. Nice!") +
    (skills.optionalMissing.length
      ? `<div class="opt-label">Nice to have:</div>` + chips(skills.optionalMissing, "opt", "")
      : "");

  $("reqs").innerHTML = reqResult.rows.length
    ? reqResult.rows.map((r) => {
        const icon = { covered: "✅", partial: "🟡", missing: "❌" }[r.status];
        const ev = r.status === "missing"
          ? "Not clearly shown in your resume."
          : r.skillsCovered && r.coverage === 0.8
            ? "The skills it names are on your resume. Consider adding a bullet with a concrete example."
            : `Matched with: <mark>“${esc(r.evidence)}”</mark> (${Math.round(r.similarity * 100)}% similar)`;
        return `<li><span class="icon">${icon}</span><div><div class="req">${esc(r.requirement)}</div><div class="ev">${ev}</div></div></li>`;
      }).join("")
    : `<li class="empty">The AI model isn't available, so requirement-by-requirement matching is off. Skill matching still works.</li>`;

  $("tips").innerHTML = tips.map((t) => `<li>${esc(t)}</li>`).join("");
  $("results").scrollIntoView({ behavior: "smooth", block: "start" });
}

function setBar(key, value) {
  const pct = value === null || value === undefined ? null : Math.round(value * 100);
  $(`bar-${key}`).style.width = `${pct ?? 0}%`;
  $(`pct-${key}`).textContent = pct === null ? "n/a" : `${pct}%`;
}

function chips(list, cls, emptyMsg) {
  return list.length
    ? list.map((s) => `<span class="chip ${cls}" title="${esc(s.category)}">${esc(s.name)}</span>`).join("")
    : `<span class="empty">${emptyMsg}</span>`;
}

function animateNumber(target, cb) {
  const start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / 900);
    cb(Math.round(target * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
