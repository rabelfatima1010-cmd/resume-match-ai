// AI writer: a small LLM running in the browser via WebLLM (WebGPU). No server, no API key.
// Every output goes through the hallucination guard (guard.js); if it fails, we retry once
// telling the model exactly what it added, then show any remaining warning to the user.
import { checkGenerated } from "./guard.js";

const WEBLLM_URL = "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm";
export const MODELS = {
  // size = one-time download, cached by the browser afterwards.
  // Tested on 24 weak bullets from the benchmark CVs: both models were flagged by the guard 4/24 times,
  // but 0.5B changed facts the guard can't see (e.g. "Lighthouse performance" -> "accessibility score")
  // about 3x as often, so 1.5B is the default. 0.5B stays for slower devices (~2x faster).
  better: { id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC", label: "Recommended · Qwen2.5 1.5B", size: "≈ 850 MB" },
  fast: { id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC", label: "Faster, smaller · Qwen2.5 0.5B", size: "≈ 280 MB" },
};

export async function webgpuSupported() {
  try {
    return Boolean(navigator.gpu && (await navigator.gpu.requestAdapter()));
  } catch {
    return false;
  }
}

let engine = null, engineId = null;
export async function loadWriter(modelKey, onProgress = () => {}) {
  const model = MODELS[modelKey];
  if (engine && engineId === model.id) return engine;
  const webllm = await import(WEBLLM_URL);
  if (engine) await engine.unload();
  engine = await webllm.CreateMLCEngine(model.id, { initProgressCallback: (p) => onProgress(p.progress ?? 0, p.text) });
  engineId = model.id;
  return engine;
}
export const writerReady = () => Boolean(engine);

// ------------------------------------------------------------- prompts
const BULLET_SYSTEM = `You improve resume bullet points for a specific job.
Rules: start with a strong past-tense verb; keep the original facts; never add tools, skills, numbers or results that are not in the original bullet; if no result is given, end with "(add a result, e.g. X%)". One sentence. Output only the bullet.`;
const BULLET_SHOTS = [
  { role: "user", content: "Job: Marketing Executive\nBullet: Responsible for handling social media accounts" },
  { role: "assistant", content: "Managed the brand's social media accounts, planning and publishing content every week (add a result, e.g. X% follower growth)" },
  { role: "user", content: "Job: Software Engineer\nBullet: Worked on fixing bugs in the mobile app" },
  { role: "assistant", content: "Fixed bugs in the mobile app, improving stability for users (add a result, e.g. X% fewer crashes)" },
];
const SUMMARY_SYSTEM = `Write a 2-sentence professional summary for the top of a resume, tailored to the job.
Use only facts from the resume. Never invent numbers, employers, tools or skills. Resume style: no name and no pronouns (no I, my, she, he). Start with the job title, e.g. "Data analyst with…". Output only the summary.`;
const LETTER_SYSTEM = `Write a short cover letter (3 short paragraphs, under 170 words) for the job, using only facts from the resume.
Never invent numbers, employers, tools or skills the resume doesn't mention. Start with "Dear Hiring Manager," and end with "Best regards," on its own line. Output only the letter.`;

export const prompts = {
  bullet: (bullet, jobTitle, jobSkills) => [
    { role: "system", content: BULLET_SYSTEM }, ...BULLET_SHOTS,
    { role: "user", content: `Job: ${jobTitle}${jobSkills ? ` (${jobSkills})` : ""}\nBullet: ${bullet}` },
  ],
  summary: (resume, jobTitle, jd) => [
    { role: "system", content: SUMMARY_SYSTEM },
    { role: "user", content: `Job: ${jobTitle}\nJob description (short): ${jd.slice(0, 700)}\n\nResume:\n${resume.slice(0, 2500)}` },
  ],
  letter: (resume, jobTitle, jd) => [
    { role: "system", content: LETTER_SYSTEM },
    { role: "user", content: `Job: ${jobTitle}\nJob description (short): ${jd.slice(0, 900)}\n\nResume:\n${resume.slice(0, 2500)}` },
  ],
};

/**
 * Generate text, check it with the guard, retry once with feedback if needed.
 * source = the resume: anything the output adds that the resume doesn't contain gets flagged.
 */
export async function generate(messages, source, { maxTokens = 120, allowFirstPerson = false } = {}) {
  const run = async (msgs) => (await engine.chat.completions.create({ messages: msgs, temperature: 0.2, max_tokens: maxTokens })).choices[0].message.content.trim();
  let text = await run(messages);
  let check = checkGenerated(text, source, { allowFirstPerson });
  let retried = false;
  if (!check.ok) {
    retried = true;
    const problems = check.issues.map((i) => (i.type === "person" ? 'do not use "I" or "my"' : `do not mention "${i.text}"`)).join("; ");
    const second = await run([...messages, { role: "assistant", content: text }, { role: "user", content: `Rewrite it: ${problems}, because it is not in the resume. Keep everything else.` }]);
    const check2 = checkGenerated(second, source, { allowFirstPerson });
    if (check2.issues.length <= check.issues.length) { text = second; check = check2; }
  }
  return { text, check, retried };
}
