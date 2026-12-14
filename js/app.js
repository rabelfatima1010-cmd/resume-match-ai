// ResumeMatch AI: the page logic. Everything runs in the browser; nothing is uploaded.
import { buildTips, lineHeat } from "./matcher.js";
import { modelReady, hasModel, embed } from "./embed.js";
import { scoreMatch } from "./score.js";
import { analyzeBullets } from "./bullets.js";
import { buildRoadmap } from "./roadmap.js";
import { drawScoreCard } from "./card.js";
import { SAMPLE_RESUME, SAMPLE_JD } from "./samples.js";
import { atsCheck, jobTitle, splitJobs } from "./ats.js";
import { MODELS, webgpuSupported, loadWriter, writerReady, prompts, generate } from "./writer.js";
import { describeIssues } from "./guard.js";

// ✏️ Change these to your own details.
const AUTHOR = {
  name: "Rabel Fatima",
  profile: "https://github.com/rabelfatima1010-cmd", // swap for your LinkedIn URL if you like
  source: "https://github.com/rabelfatima1010-cmd/resume-match-ai",
};
const SITE = "resumematch-by-rabel.vercel.app";

const PDFJS_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs";
const PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs";

const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

$("author").textContent = AUTHOR.name;
$("author").href = AUTHOR.profile;
$("source").href = AUTHOR.source;

// ------------------------------------------------------------ AI model (see embed.js)
modelReady.then((ok) => {
  const status = $("model-status");
  status.className = `status ${ok ? "ready" : "failed"}`;
  status.querySelector(".text").textContent = ok
    ? "AI model ready · running on your device"
    : "AI model couldn't load: using skill matching only";
});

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
    btn.textContent = hasModel() ? "Analysing…" : "Waiting for AI model…";
  }

  try {
    await modelReady;
    const { score, skills, reqResult, reqVecs } = await scoreMatch(resume, jd, hasModel() ? embed : null);

    // heatmap over the resume's own lines (keeps the original layout)
    let heat = null;
    if (reqVecs) {
      const rawLines = resume.split("\n");
      const scorable = rawLines.map((l) => l.trim()).filter((l) => l.length >= 15);
      const levels = new Map(lineHeat(await embed(scorable), reqVecs).map((h, i) => [scorable[i], h]));
      heat = rawLines.map((l) => ({ text: l, heat: levels.get(l.trim()) ?? null }));
    }

    lastResult = { score, skills, jd, resume };
    render({
      score,
      skills,
      reqResult,
      heat,
      bullets: analyzeBullets(resume),
      roadmap: buildRoadmap(skills.missing, skills.optionalMissing),
      tips: buildTips(resume, skills, reqResult.rows),
      ats: atsCheck(resume),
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
function render({ score, skills, reqResult, heat, bullets, roadmap, tips, ats, live }) {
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

  $("matched").innerHTML = skills.matched.length
    ? skills.matched.map((s) =>
        s.how === "listed"
          ? `<span class="chip opt" title="Only in your skills list: add a bullet that shows you used it (half credit for now)">${esc(s.name)} · listed only</span>`
        : s.how === "similar"
          ? `<span class="chip sem" title="Not named, but this line means something similar: “${esc(s.line)}” (half credit)">≈ ${esc(s.name)}</span>`
          : `<span class="chip ok" title="Shown in your experience or projects">${esc(s.name)}</span>`).join("") +
      (skills.matched.some((s) => s.how !== "shown")
        ? `<div class="opt-label">Amber = only listed, blue ≈ = found by meaning (hover for the line). Both get half credit: name the skill in a bullet to get full credit.</div>`
        : "")
    : `<span class="empty">No matching skills detected yet.</span>`;
  $("missing").innerHTML = chips(skills.missing, "no", "No required skills missing. Nice!") +
    (skills.optionalMissing.length
      ? `<div class="opt-label">Nice to have:</div>` + chips(skills.optionalMissing, "opt", "")
      : "");

  renderHeatmap(heat);
  renderAts(ats);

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
    ? bullets.map((b, i) => `<div class="bullet" data-i="${i}">
        <div class="orig">${esc(b.original)}</div>
        <div class="issues">${b.issues.map((i) => `<span class="issue">${esc(i)}</span>`).join("")}</div>
        <div class="better"><span>✅ ${esc(b.suggestion)}</span><button class="copy" data-copy="${esc(b.suggestion)}">Copy</button></div>
        <button class="ai-btn" data-orig="${esc(b.original)}" ${writerReady() ? (writing ? "disabled" : "") : "disabled title=\"Load the AI writer first (below)\""}>✨ Rewrite with AI for this job</button>
        <div class="ai-slot"></div>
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

// ------------------------------------------------------------ ATS check
function renderAts({ score, checks }) {
  const pill = $("ats-score");
  pill.textContent = `${score}% ATS-ready`;
  pill.className = `pill ${score >= 85 ? "good" : score >= 60 ? "mid" : "bad"}`;
  $("ats").innerHTML = checks.map((c) =>
    `<li><span>${c.ok ? "✅" : "⚠️"}</span><div>${esc(c.label)}${c.ok ? "" : `<div class="fix">${esc(c.fix)}</div>`}</div></li>`).join("");
}

// ------------------------------------------------------------ AI writer
const outBlock = (text, check) =>
  `<div class="ai-out"><span>${esc(text)}</span><button class="copy" data-copy="${esc(text)}">Copy</button></div>` +
  (check.ok ? "" : `<div class="warn">${esc(describeIssues(check.issues))}</div>`);

$("writer-model").innerHTML = Object.entries(MODELS)
  .map(([k, m]) => `<option value="${k}">${esc(m.label)} (${m.size}, one-time download)</option>`).join("");

webgpuSupported().then((ok) => {
  if (ok) {
    $("writer-note").textContent = "Downloads once, then it's cached by your browser. Works best on a laptop/desktop with Chrome or Edge.";
  } else {
    $("writer-load").disabled = true;
    $("writer-note").textContent = "Your browser doesn't support WebGPU, so the AI writer can't run here. Try Chrome or Edge on a laptop/desktop. Everything else on this page still works.";
  }
});

$("writer-load").addEventListener("click", async () => {
  const btn = $("writer-load");
  btn.disabled = true;
  $("writer-model").disabled = true;
  const bar = $("writer-progress");
  bar.hidden = false;
  try {
    await loadWriter($("writer-model").value, (p, text) => {
      bar.querySelector("i").style.width = `${Math.round(p * 100)}%`;
      bar.querySelector("span").textContent = `${Math.round(p * 100)}% · ${text.split(".")[0].slice(0, 70)}`;
    });
    bar.hidden = true;
    $("writer-setup").hidden = true;
    $("writer-tools").hidden = false;
    $("writer-note").textContent = `✅ AI writer ready (${MODELS[$("writer-model").value].label}). Use “✨ Rewrite with AI” on any weak bullet above, or the buttons below.`;
    document.querySelectorAll(".ai-btn").forEach((b) => { b.disabled = false; b.removeAttribute("title"); });
  } catch (err) {
    console.error(err);
    bar.hidden = true;
    btn.disabled = false;
    $("writer-model").disabled = false;
    $("writer-note").textContent = "The AI writer couldn't load (not enough GPU memory, or the download was interrupted). Try the Fast model, or try again.";
  }
});

let writing = false;
const setWriting = (on) => {
  writing = on;
  document.querySelectorAll(".ai-btn, #gen-summary, #gen-letter").forEach((b) => { b.disabled = on; });
};
async function write(slot, messages, opts) {
  if (writing) return;
  setWriting(true);
  slot.innerHTML = `<div class="ai-out loading">✨ Writing… (a few seconds; the first run takes longer)</div>`;
  try {
    const { text, check } = await generate(messages, lastResult.resume, opts);
    slot.innerHTML = outBlock(text, check);
  } catch (err) {
    console.error(err);
    slot.innerHTML = `<div class="warn">Something went wrong while writing. Please try again.</div>`;
  } finally {
    setWriting(false);
  }
}

const jobSkills = () => [...lastResult.skills.matched, ...lastResult.skills.missing].map((s) => s.name).slice(0, 10).join(", ");

$("bullets").addEventListener("click", (e) => {
  const btn = e.target.closest(".ai-btn");
  if (!btn || !lastResult || !writerReady()) return;
  write(btn.nextElementSibling, prompts.bullet(btn.dataset.orig, jobTitle(lastResult.jd), jobSkills()), { maxTokens: 90 });
});

function genBlock(id, title) {
  let block = $(id);
  if (!block) {
    block = document.createElement("div");
    block.id = id;
    block.className = "gen-block";
    block.innerHTML = `<h4>${title}</h4><div class="ai-slot"></div>`;
    $("writer-out").append(block);
  }
  return block.querySelector(".ai-slot");
}
$("gen-summary").addEventListener("click", () => {
  if (!lastResult || writing) return;
  write(genBlock("out-summary", "📝 Tailored summary"), prompts.summary(lastResult.resume, jobTitle(lastResult.jd), lastResult.jd), { maxTokens: 120 });
});
$("gen-letter").addEventListener("click", () => {
  if (!lastResult || writing) return;
  write(genBlock("out-letter", "✉️ Cover letter"), prompts.letter(lastResult.resume, jobTitle(lastResult.jd), lastResult.jd), { maxTokens: 320, allowFirstPerson: true });
});
$("writer-out").addEventListener("click", async (e) => {
  const btn = e.target.closest(".copy");
  if (!btn) return;
  await navigator.clipboard.writeText(btn.dataset.copy);
  btn.textContent = "Copied ✓";
  setTimeout(() => (btn.textContent = "Copy"), 1500);
});

// ------------------------------------------------------- several jobs
$("compare").addEventListener("click", async () => {
  const resume = $("resume").value.trim();
  const jobs = [$("jd").value.trim(), ...splitJobs($("more-jobs").value)].filter((j) => j.split(/\s+/).length >= 20);
  const list = $("job-rank");
  if (resume.split(/\s+/).length < 30 || jobs.length < 2) {
    list.innerHTML = `<li class="empty">Paste at least one more job description (20+ words) above. Separate jobs with a line of ---.</li>`;
    return;
  }
  const btn = $("compare");
  btn.disabled = true;
  btn.textContent = "Comparing…";
  try {
    await modelReady;
    const rows = [];
    for (const [i, jd] of jobs.entries()) {
      const r = await scoreMatch(resume, jd, hasModel() ? embed : null);
      rows.push({ title: jobTitle(jd), score: r.score, missing: r.skills.missing.map((s) => s.name), current: i === 0 });
    }
    rows.sort((a, b) => b.score - a.score);
    list.innerHTML = rows.map((r, i) => `<li class="${i === 0 ? "best" : ""}"><span class="sc">${r.score}</span><div>
        <b>${esc(r.title)}</b>${r.current ? ' <span class="tag-new">current job</span>' : ""}${i === 0 ? " 🏆 best fit" : ""}
        <div class="sub">${r.missing.length ? `Missing: ${esc(r.missing.slice(0, 6).join(", "))}` : "No required skills missing"}</div></div></li>`).join("");
  } catch (err) {
    console.error(err);
    list.innerHTML = `<li class="empty">Something went wrong while comparing. Please try again.</li>`;
  } finally {
    btn.disabled = false;
    btn.textContent = "Compare jobs";
  }
});
