# 🎯 ResumeMatch AI

**Free, private AI resume coach.** Paste your resume (or upload a PDF) and a job description. You get:

- a **match score out of 100** that **updates live as you edit your resume** ⚡
- a **resume heatmap**: every line coloured by how relevant it is to the job; click a line to jump to it and edit
- the **skills you have** and the **skills missing** for this job
- a **requirement-by-requirement check**: for each line of the job description, the AI finds the line in your resume that covers it best, even when different words are used
- a **bullet fixer** that catches weak bullet points ("Responsible for…", no numbers, passive voice) and shows a stronger rewrite
- a **free learning roadmap**: a week-by-week plan with free courses for every missing skill
- a **shareable score card** (PNG) for LinkedIn. It shows only your score and job title, never your resume.
- **new · ✨ AI writer:** a small LLM (Qwen2.5 via [WebLLM](https://webllm.mlc.ai)) runs **in your browser on WebGPU** to rewrite weak bullets for the job, write a tailored summary and a cover letter. A **hallucination guard** flags any skill, number or "I/my" the AI adds that isn't in your resume, and asks the model to fix it.
- **new · 🤖 ATS check:** contact details, standard section headings, dates, length, icons/emoji and multi-column layouts that break Applicant Tracking System parsers.
- **new · 🧭 compare with several jobs:** paste more job descriptions and see which one your resume fits best, with the skills missing for each.
- **new · 📏 an open evaluation** ([/eval.html](https://resumematch-by-rabel.vercel.app/eval.html)): on 84 hand-rated resume–job pairs, the score ranks resumes the same way as the human ratings **94.3%** of the time on held-out jobs.

🔒 **Runs 100% in your browser.** The AI model is downloaded once (≈23 MB) and runs on your device, so your resume is never uploaded anywhere. No server, no API key, no cost.

**Live demo:** https://resumematch-by-rabel.vercel.app

## Why not just ask ChatGPT?

| | Chat AI tools | ResumeMatch AI |
|---|---|---|
| Your resume is uploaded to a server | Yes | **No**, everything runs on your device |
| Score updates while you edit | No, you re-prompt each time | **Yes**, live |
| Visual heatmap of your resume | No | **Yes** |
| Same input gives the same score | Not guaranteed | **Yes**, deterministic and explainable |
| Cost / sign-up | Often needs an account | **Free, no sign-up** |

## How it works

1. **Skill detection.** Both texts are scanned against a dictionary of 100+ skills (programming, data/AI, cloud, design, marketing, soft skills). Some details are handled specially:
   - "Power BI **or** Tableau" counts as one requirement that either skill satisfies.
   - "Nice to have" skills count half.
   - Look-alike words don't trigger matches: "java" doesn't match "javascript", "I excel at" isn't the Excel skill, and "the rest of" isn't REST APIs.
2. **AI meaning match.** [`all-MiniLM-L6-v2`](https://huggingface.co/Xenova/all-MiniLM-L6-v2), a sentence-embedding model, runs in the browser via [Transformers.js](https://huggingface.co/docs/transformers.js). It turns each job requirement and each resume line into a vector, and cosine similarity finds the best match. That's how "presented findings to managers" can match "present insights to non-technical stakeholders".
   - **Synonyms:** "ML" = Machine Learning, "GCP" = Google Cloud, "k8s" = Kubernetes, "Postgres" = PostgreSQL…
   - **Evidence:** a skill *shown* in an experience/project bullet gets full credit; a skill only *listed* in a skills section gets half.
   - **Found by meaning:** if a required skill isn't named, its name is embedded and compared with every resume line ("Tracked conversions in GA4" ≈ Google Analytics). A close match (cosine ≥ 0.4) gets half credit and is shown as a blue ≈ chip.
3. **Score:** 60% skill coverage + 40% AI requirement coverage.
4. **Live mode:** embeddings are cached per sentence, so when you edit the resume only the changed lines are re-embedded and the score updates in well under a second.
5. **Heatmap:** each resume line gets its best similarity to any job requirement: strong, somewhat related, or not relevant.
6. **Bullet fixer:** rule-based checks (weak openers, missing action verb, no numbers, passive voice, length). Rewrites keep your own verb in past tense ("Responsible for creating reports" → "Created reports").
7. **Roadmap:** missing required skills first, then nice-to-haves, each linked to a free official course (Kaggle Learn, Microsoft Learn, AWS Skill Builder, Hugging Face…).
8. **Score card:** drawn on an HTML canvas in the browser; nothing is uploaded.
9. **PDF reading:** [PDF.js](https://mozilla.github.io/pdf.js/), also in the browser.

## Evaluation: does the score agree with people?

84 resume–job pairs (28 CVs × 3 jobs) were labelled 0–3 by hand **before** running the system. The threshold for "found by meaning" was chosen on the Data Analyst job only (dev) and reported on the Frontend and Marketing jobs (test).

| System | Pairwise agreement (test) | Spearman ρ (test) |
|---|---|---|
| Skills only | 86.4% | 0.582 |
| v1: skills + meaning match | 92.5% | 0.706 |
| **v2: + evidence + found-by-meaning** | **94.3%** | **0.736** |

*Pairwise agreement* = for two resumes on the same job with different human labels, how often the higher-rated one also gets the higher score. Honest limits: one labeller, a small set, and it's the same data as the [HireFlow](https://hireflow-by-rabel.vercel.app/eval.html) benchmark. Lower thresholds scored better on dev but worse on test (overfitting), so they were not used. Run it yourself at `/eval.html`.

## AI writer: which model?

Both Qwen2.5 models were run on 24 weak bullets from the benchmark CVs with the same prompt:

| | Qwen2.5 1.5B (default) | Qwen2.5 0.5B |
|---|---|---|
| Download (one time) | ≈ 850 MB | ≈ 280 MB |
| Time for 24 bullets (laptop GPU) | 167 s | 77 s |
| Flagged by the guard (skill/number/"I" not in resume) | 4 / 24 | 4 / 24 |
| Changed or dropped a fact, by hand check (guard can't see these) | 2 / 24 | 6 / 24 |
| Still flagged after the guard's one retry (1.5B) | **2 / 24**, shown with a ⚠️ warning | |

The 1.5B model's typical mistake is copying skills from the job description, which the guard catches. The 0.5B model more often changes facts ("Lighthouse performance" → "accessibility score"), which a rule can't catch. So 1.5B is the default and 0.5B is offered for slower devices. **Always read AI text before you use it.**

## Run locally

It's a static site, so there's no build step:

```bash
python -m http.server 5500     # then open http://localhost:5500
```

Run the tests (Node 20+, nothing to install):

```bash
node --test tests/
```

## Deploy (free)

Push to GitHub, then go to [vercel.com](https://vercel.com), click **Add New → Project**, import the repo and click **Deploy**. There's nothing to configure.

## Project structure

```
index.html        page layout
css/style.css     styling (responsive)
js/app.js         UI, AI model + embedding cache, live mode, heatmap, share dialog, PDF reading
js/matcher.js     skill matching (synonyms, evidence), requirement matching, heatmap levels, scoring, tips
js/score.js       one scoring function shared by the app and the evaluation
js/embed.js       loads the embedding model, caches sentence vectors
js/writer.js      ✨ AI writer: WebLLM, prompts, guard + one retry
js/guard.js       hallucination guard (skills / numbers / first person not in the resume)
js/ats.js         ATS check, job title reader, splitting several jobs
js/eval.js        evaluation page logic (eval.html), js/agreement.js = metrics
js/bench/         labelled resume–job benchmark data
js/bullets.js     bullet fixer
js/roadmap.js     learning roadmap + free course links
js/card.js        shareable score card (canvas)
js/skills.js      skill dictionary: add your own skills here
js/samples.js     sample resume + job description
tests/            unit tests (node --test)
```

## Tech

JavaScript · Transformers.js (on-device embeddings) · WebLLM + WebGPU (on-device LLM) · Evaluation (pairwise agreement, Spearman) · Canvas API · PDF.js · Vercel
