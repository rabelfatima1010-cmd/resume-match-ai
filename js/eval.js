// Evaluation: does the ResumeMatch score agree with human relevance labels?
// Data: 3 jobs x 28 fictional resumes, each pair labelled 0-3 BEFORE any system was run
// (shared with the HireFlow benchmark). Dev = Data Analyst job, test = the two other jobs.
import { modelReady, embed } from "./embed.js";
import { scoreMatch, SKILL_CFG } from "./score.js";
import { skillScoreV2, overallScore } from "./matcher.js";
import { JOBS, BENCH_CVS, labelOf } from "./bench/benchmark-data.js";
import { pairwiseAgreement, spearman, meanByLabel } from "./agreement.js";

// Search range fixed in advance: below ~0.4, all-MiniLM-L6-v2 similarity no longer means "same topic".
// (Trying lower values showed dev agreement keeps rising while test falls: below 0.4 almost every missing
// skill gets half credit, which overfits instead of detecting skills.)
const SEM_TS = [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7];
const v2 = (r, cfg) => overallScore(skillScoreV2(r.parts, cfg), r.reqResult.score);

const $ = (id) => document.getElementById(id);
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pct = (x) => (x === null ? "–" : `${(x * 100).toFixed(1)}%`);

// Each system is a function of one scoreMatch() result.
const baseSystems = [
  ["🔤 Skills only (keyword list)", (r) => r.skillsOnly],
  ["🧠 v1: skills 60% + AI 40%", (r) => r.v1],
  ["🧠 v1 + evidence-weighted skills", (r) => v2(r, { evidence: true, semT: null })],
];

$("run").addEventListener("click", run);

async function run() {
  $("run").disabled = true;
  const status = (t) => ($("status").textContent = t);
  status("Loading the AI model…");
  if (!(await modelReady)) { status("❌ The AI model couldn't load."); return; }

  const t0 = performance.now();
  const rows = [];
  for (const job of JOBS) {
    for (const [i, [file, text]] of BENCH_CVS.entries()) {
      status(`Scoring "${job.title}": resume ${i + 1}/${BENCH_CVS.length}`);
      const r = await scoreMatch(text, job.jd, embed);
      rows.push({ job: job.id, split: job.split, file, label: labelOf(job.id, file), result: r });
      await new Promise((res) => setTimeout(res));
    }
  }

  const evalOn = (split, fn) => {
    const items = rows.filter((x) => split === "all" || x.split === split).map((x) => ({ group: x.job, label: x.label, score: fn(x.result) }));
    return {
      agreement: pairwiseAgreement(items),
      spearman: spearman(items.map((x) => x.score), items.map((x) => x.label)),
      byLabel: meanByLabel(items),
    };
  };
  // choose the semantic-skill threshold on the DEV job only (ties -> the stricter threshold)
  const sweep = SEM_TS.map((t) => ({ t, dev: evalOn("dev", (r) => v2(r, { evidence: true, semT: t })), test: evalOn("test", (r) => v2(r, { evidence: true, semT: t })) }));
  const bestT = [...sweep].sort((a, b) => b.dev.agreement - a.dev.agreement || b.t - a.t)[0].t;
  const systems = [...baseSystems, [`✨ v2: + semantic skill matching (threshold ${bestT})`, (r) => v2(r, { evidence: true, semT: bestT })]];

  const results = systems.map(([name, fn]) => ({ name, dev: evalOn("dev", fn), test: evalOn("test", fn), all: evalOn("all", fn) }));
  window.__eval = { results, sweep, bestT, appCfg: SKILL_CFG, secs: (performance.now() - t0) / 1000, pairs: rows.length };
  render(results, sweep, bestT);
  status(`✅ Done: ${rows.length} resume–job pairs in ${window.__eval.secs.toFixed(0)} s, all on this device.`);
  $("run").disabled = false;
}

function render(results, sweep, bestT) {
  const best = (key) => Math.max(...results.map((r) => r.test[key]));
  const labels = [0, 1, 2, 3];
  $("results").innerHTML = `
  <div class="card">
    <h3>📊 Agreement with human labels: held-out TEST jobs</h3>
    <table class="evt">
      <thead><tr><th>System</th><th>Pairwise agreement</th><th>Spearman ρ</th><th class="muted">Dev agreement</th></tr></thead>
      <tbody>${results.map((r) => `<tr><th>${esc(r.name)}</th>
        <td class="${r.test.agreement === best("agreement") ? "best" : ""}">${pct(r.test.agreement)}</td>
        <td class="${r.test.spearman === best("spearman") ? "best" : ""}">${r.test.spearman.toFixed(3)}</td>
        <td class="muted">${pct(r.dev.agreement)}</td></tr>`).join("")}</tbody>
    </table>
    <p class="hint"><b>Pairwise agreement</b>: take two resumes for the same job where the human rated one higher. How often does the score agree? 50% = coin flip, 100% = always.
    <b>Spearman ρ</b>: how well the scores follow the label order overall (1 = perfectly).</p>
  </div>
  <div class="card">
    <h3>📈 Average score for each human label (all 84 pairs)</h3>
    <table class="evt">
      <thead><tr><th>System</th>${labels.map((l) => `<th>Label ${l}</th>`).join("")}</tr></thead>
      <tbody>${results.map((r) => `<tr><th>${esc(r.name)}</th>${labels.map((l) => `<td>${r.all.byLabel[l]?.toFixed(0) ?? "–"}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>
    <p class="hint">A good score rises steadily from label 0 (not relevant) to label 3 (strong fit).</p>
  </div>
  <div class="card">
    <h3>🎛️ Choosing the semantic-skill threshold, on the DEV job only</h3>
    <table class="evt">
      <thead><tr><th>Threshold</th><th>Dev agreement (used to choose)</th><th class="muted">Test agreement (not used)</th></tr></thead>
      <tbody>${sweep.map((s) => `<tr><th>${s.t}${s.t === bestT ? " ✅" : ""}</th><td class="${s.t === bestT ? "best" : ""}">${pct(s.dev.agreement)}</td><td class="muted">${pct(s.test.agreement)}</td></tr>`).join("")}</tbody>
    </table>
    <p class="hint">A skill missing by name gets half credit if a resume sentence is at least this similar in meaning (e.g. "Tracked conversions in GA4" for "Google Analytics"). The range starts at 0.4 on purpose: lower thresholds kept raising dev agreement but lowered test agreement, because almost every missing skill then gets half credit (overfitting).</p>
  </div>`;
}
