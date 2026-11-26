# 🎯 ResumeMatch AI

**Free, private AI resume coach.** Paste your resume (or upload a PDF) and a job description. You get:

- a **match score out of 100** that **updates live as you edit your resume** ⚡
- a **resume heatmap**: every line coloured by how relevant it is to the job; click a line to jump to it and edit
- the **skills you have** and the **skills missing** for this job
- a **requirement-by-requirement check**: for each line of the job description, the AI finds the line in your resume that covers it best, even when different words are used
- a **bullet fixer** that catches weak bullet points ("Responsible for…", no numbers, passive voice) and shows a stronger rewrite
- a **free learning roadmap**: a week-by-week plan with free courses for every missing skill
- a **shareable score card** (PNG) for LinkedIn. It shows only your score and job title, never your resume.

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
3. **Score:** 60% skill coverage + 40% AI requirement coverage.
4. **Live mode:** embeddings are cached per sentence, so when you edit the resume only the changed lines are re-embedded and the score updates in well under a second.
5. **Heatmap:** each resume line gets its best similarity to any job requirement: strong, somewhat related, or not relevant.
6. **Bullet fixer:** rule-based checks (weak openers, missing action verb, no numbers, passive voice, length). Rewrites keep your own verb in past tense ("Responsible for creating reports" → "Created reports").
7. **Roadmap:** missing required skills first, then nice-to-haves, each linked to a free official course (Kaggle Learn, Microsoft Learn, AWS Skill Builder, Hugging Face…).
8. **Score card:** drawn on an HTML canvas in the browser; nothing is uploaded.
9. **PDF reading:** [PDF.js](https://mozilla.github.io/pdf.js/), also in the browser.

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
js/matcher.js     skill matching, requirement matching, heatmap levels, scoring, tips
js/bullets.js     bullet fixer
js/roadmap.js     learning roadmap + free course links
js/card.js        shareable score card (canvas)
js/skills.js      skill dictionary: add your own skills here
js/samples.js     sample resume + job description
tests/            unit tests (node --test)
```

## Tech

JavaScript · Transformers.js (on-device AI) · Sentence embeddings · Canvas API · PDF.js · Vercel
