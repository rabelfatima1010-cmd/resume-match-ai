// Sentence-embedding model (runs in the browser) with a per-sentence cache.
const TRANSFORMERS_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/+esm";
const MODEL = "Xenova/all-MiniLM-L6-v2";

let extractor = null;
export const modelReady = (async () => {
  try {
    const { pipeline } = await import(TRANSFORMERS_URL);
    extractor = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
    return true;
  } catch (err) {
    console.error("AI model failed to load", err);
    return false;
  }
})();

export const hasModel = () => Boolean(extractor);

// Cached per sentence, so live re-scoring only embeds lines that changed.
const cache = new Map();
export async function embed(texts) {
  const todo = [...new Set(texts.filter((t) => !cache.has(t)))];
  for (let i = 0; i < todo.length; i += 64) {
    const batch = todo.slice(i, i + 64);
    const out = (await extractor(batch, { pooling: "mean", normalize: true })).tolist();
    batch.forEach((t, j) => cache.set(t, out[j]));
  }
  return texts.map((t) => cache.get(t));
}
