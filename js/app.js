// ResumeMatch AI: the page logic. Everything runs in the browser; nothing is uploaded.
import {
  compareSkills, extractSkills, extractRequirements, splitSentences, matchRequirements, overallScore, buildTips, lineHeat,
} from "./matcher.js";
import { analyzeBullets } from "./bullets.js";
import { buildRoadmap } from "./roadmap.js";
import { drawScoreCard } from "./card.js";
import { SAMPLE_RESUME, SAMPLE_JD } from "./samples.js";

// ✏️ Change these to your own details.
const AUTHOR = {
  name: "Rabel Fatima",
  profile: "https://github.com/rabelfatima1010-cmd", // swap for your LinkedIn URL if you like
  source: "https://github.com/rabelfatima1010-cmd/resume-match-ai",
};
const SITE = "resumematch-by-rabel.vercel.app";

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

// Embeddings are cached per sentence, so live re-scoring only embeds lines that changed.
const cache = new Map();
async function embed(texts) {
  const todo = [...new Set(texts.filter((t) => !cache.has(t)))];
  if (todo.length) {
    const out = (await extractor(todo, { pooling: "mean", normalize: true })).tolist();
    todo.forEach((t, i) => cache.set(t, out[i]));
  }
  return texts.map((t) => cache.get(t));
}

// ----------------------------------------------------------- inputs
const countWords = (el, out) => {
  const n = el.value.trim() ? el.value.trim().split(/\s+/).length : 0;
  $(out).textContent = `${n} words`;
};

let liveTimer = null;
const scheduleLive = () => {
  if ($("results").hidden) return;
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => analyze({ live: true }), 600);
};
$("resume").addEventListener("input", () => { countWords($("resume"), "resume-count"); scheduleLive(); });
$("jd").addEventListener("input", () => { countWords($("jd"), "jd-count"); scheduleLive(); });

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
    scheduleLive();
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
$("check").addEventListener("click", () => analyze());

let lastScore = null;
let lastResult = null;
let running = false, rerun = false;

async function analyze({ live = false } = {}) {
  if (running) { rerun = live; return; }
  const resume = $("resume").value.trim();
  const jd = $("jd").value.trim();
  if (resume.split(/\s+/).length < 30 || jd.split(/\s+/).length < 20) {
    if (!live) showError("Please paste a full resume and a full job description first.");
    return;
  }
  showError("");
  running = true;
  const btn = $("check");
  if (!live) {
    btn.disabled = true;
    btn.textContent = extractor ? "Analysing…" : "Waiting for AI model…";
  }

  try {
    const skills = compareSkills(resume, jd);
    const requirements = extractRequirements(jd);
    let reqResult = { rows: [], score: null };
    let heat = null;

    await modelReady;
    if (extractor && requirements.length) {
      const resumeLines = splitSentences(resume, 15).slice(0, 150);
      const reqVecs = await embed(requirements);
      const resVecs = await embed(resumeLines);
      const resumeSkills = new Set(extractSkills(resume).map((s) => s.name));
      reqResult = matchRequirements(requirements, reqVecs, resumeLines, resVecs, resumeSkills);

      // heatmap over the resume's own lines (keeps the original layout)
      const rawLines = resume.split("\n");
      const scorable = rawLines.map((l) => l.trim()).filter((l) => l.length >= 15);
      const levels = new Map(lineHeat(await embed(scorable), reqVecs).map((h, i) => [scorable[i], h]));
      heat = rawLines.map((l) => ({ text: l, heat: levels.get(l.trim()) ?? null }));
    }

    const score = overallScore(skills.score, reqResult.score);
    lastResult = { score, skills, jd };
    render({
      score,
      skills,
      reqResult,
      heat,
      bullets: analyzeBullets(resume),
      roadmap: buildRoadmap(skills.missing, skills.optionalMissing),
      tips: buildTips(resume, skills, reqResult.rows),
      live,
    });
  } catch (err) {
    console.error(err);
    if (!live) showError("Something went wrong while analysing. Please try again.");
  } finally {
    running = false;
    btn.disabled = false;
    btn.textContent = "Check match";
    if (rerun) { rerun = false; analyze({ live: true }); }
  }
}

// ----------------------------------------------------------- render
function render({ score, skills, reqResult, heat, bullets, roadmap, tips, live }) {
  $("results").hidden = false;
  $("live-hint").hidden = false;

  const color = score >= 75 ? "var(--good)" : score >= 55 ? "var(--mid)" : "var(--bad)";
  const ring = $("ring");
  ring.style.setProperty("--c", color);
  const from = live && lastScore !== null ? lastScore : 0;
  animateNumber(from, score, (v) => { $("score").textContent = v; ring.style.setProperty("--p", v); });
  showDelta(live && lastScore !== null ? score - lastScore : 0);
  lastScore = score;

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

  renderHeatmap(heat);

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

  $("bullets").innerHTML = bullets.length
    ? bullets.map((b) => `<div class="bullet">
        <div class="orig">${esc(b.original)}</div>
        <div class="issues">${b.issues.map((i) => `<span class="issue">${esc(i)}</span>`).join("")}</div>
        <div class="better"><span>✅ ${esc(b.suggestion)}</span><button class="copy" data-copy="${esc(b.suggestion)}">Copy</button></div>
      </div>`).join("")
    : `<p class="empty">Your bullet points look strong: action verbs and numbers. 💪</p>`;

  $("roadmap").innerHTML = roadmap.length
    ? roadmap.map((r) => `<li><span class="wk">Week ${r.week}</span><div>
        <div class="sk">${esc(r.skill)}${r.optional ? '<span class="tag">nice to have</span>' : ""}</div>
        <div class="sub">📘 <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.resource)}</a> (free)</div>
        <div class="sub">🛠️ ${esc(r.project)}</div></div></li>`).join("")
    : `<li class="empty">No skill gaps for this job. You're ready to apply! 🚀</li>`;

  $("tips").innerHTML = tips.map((t) => `<li>${esc(t)}</li>`).join("");
  if (!live) $("results").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderHeatmap(heat) {
  if (!heat) {
    $("heatmap").innerHTML = `<p class="empty">The heatmap needs the AI model, which couldn't load.</p>`;
    return;
  }
  $("heatmap").innerHTML = heat.map((h, i) => {
    if (!h.text.trim()) return "";
    const cls = h.heat ? h.heat.level : "plain";
    const title = h.heat ? `${Math.round(h.heat.similarity * 100)}% related to the job` : "";
    return `<div class="hl ${cls}" data-line="${i}" title="${title}">${esc(h.text.trim())}</div>`;
  }).join("");
}

// Click a heatmap line: jump to it in the resume box so it can be edited.
$("heatmap").addEventListener("click", (e) => {
  const el = e.target.closest(".hl[data-line]");
  if (!el || el.classList.contains("plain")) return;
  const ta = $("resume");
  const lines = ta.value.split("\n");
  const idx = Number(el.dataset.line);
  const start = lines.slice(0, idx).reduce((n, l) => n + l.length + 1, 0);
  ta.focus();
  ta.setSelectionRange(start, start + lines[idx].length);
  ta.scrollTop = Math.max(0, (idx - 3) * 20);
  ta.scrollIntoView({ behavior: "smooth", block: "center" });
});

$("bullets").addEventListener("click", async (e) => {
  const btn = e.target.closest(".copy");
  if (!btn) return;
  await navigator.clipboard.writeText(btn.dataset.copy);
  btn.textContent = "Copied ✓";
  setTimeout(() => (btn.textContent = "Copy"), 1500);
});

function showDelta(d) {
  const el = $("delta");
  if (!d) { el.hidden = true; return; }
  el.hidden = false;
  el.className = `delta ${d > 0 ? "up" : "down"}`;
  el.textContent = `${d > 0 ? "+" : ""}${d}`;
  // restart the pop animation
  el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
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

function animateNumber(from, target, cb) {
  const start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / 700);
    cb(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ----------------------------------------------------------- share card
const guessTitle = (jd) =>
  (jd.split("\n").map((l) => l.trim()).find((l) => l.length > 3 && l.length <= 70) || "this job")
    .replace(/\s+[-–|]\s.*$|:.*$/, "").replace(/\s*\(.*\)\s*$/, "").trim().slice(0, 60);

function drawCard() {
  if (!lastResult) return;
  drawScoreCard($("card-canvas"), {
    score: lastResult.score,
    jobTitle: $("card-title").value.trim() || "this job",
    matched: lastResult.skills.matched.length,
    missing: lastResult.skills.missing.length,
    site: SITE,
  });
}

$("share").addEventListener("click", () => {
  if (!lastResult) return;
  $("card-title").value = guessTitle(lastResult.jd);
  $("card-linkedin").href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`https://${SITE}`)}`;
  drawCard();
  $("share-dialog").showModal();
});
$("card-title").addEventListener("input", drawCard);
$("card-close").addEventListener("click", () => $("share-dialog").close());
$("card-download").addEventListener("click", () => {
  const a = document.createElement("a");
  a.download = `resume-match-${lastResult.score}.png`;
  a.href = $("card-canvas").toDataURL("image/png");
  a.click();
});
