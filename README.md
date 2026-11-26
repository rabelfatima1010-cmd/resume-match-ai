# 🎯 ResumeMatch AI

**Free, private AI resume checker.** Paste your resume (or upload a PDF) and a job description. You get:

- a **match score out of 100**
- the **skills you have** and the **skills missing** for this job
- a **requirement-by-requirement check**: for each line of the job description, the AI finds the line in your resume that covers it best, even when different words are used
- **practical tips** to improve your resume for this job

🔒 **Runs 100% in your browser.** The AI model is downloaded once (≈23 MB) and runs on your device, so your resume is never uploaded anywhere. No server, no API key, no cost.

**Live demo:** https://rabel-resume-match.vercel.app

## How it works

1. **Skill detection.** Both texts are scanned against a dictionary of 100+ skills (programming, data/AI, cloud, design, marketing, soft skills). Some details are handled specially:
   - "Power BI **or** Tableau" counts as one requirement that either skill satisfies.
   - "Nice to have" skills count half.
   - Look-alike words don't trigger matches: "java" doesn't match "javascript", "I excel at" isn't the Excel skill, and "the rest of" isn't REST APIs.
2. **AI meaning match.** [`all-MiniLM-L6-v2`](https://huggingface.co/Xenova/all-MiniLM-L6-v2), a sentence-embedding model, runs in the browser via [Transformers.js](https://huggingface.co/docs/transformers.js). It turns each job requirement and each resume line into a vector, and cosine similarity finds the best match. That's how "presented findings to managers" can match "present insights to non-technical stakeholders".
3. **Score:** 60% skill coverage + 40% AI requirement coverage.
4. **PDF reading:** [PDF.js](https://mozilla.github.io/pdf.js/), also in the browser.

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
js/app.js         UI, AI model loading, PDF reading
js/matcher.js     matching + scoring logic (pure functions, unit-tested)
js/skills.js      skill dictionary: add your own skills here
js/samples.js     sample resume + job description
tests/            unit tests (node --test)
```

## Tech

JavaScript · Transformers.js (on-device AI) · Sentence embeddings · PDF.js · Vercel
