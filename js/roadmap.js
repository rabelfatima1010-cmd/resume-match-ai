// Free learning resources for missing skills (links checked Nov 2026).
// Skills without an entry fall back to a YouTube search.
const RESOURCES = {
  "Python": ["Kaggle Learn: Python", "https://www.kaggle.com/learn/python"],
  "Pandas": ["Kaggle Learn: Pandas", "https://www.kaggle.com/learn/pandas"],
  "SQL": ["Kaggle Learn: Intro to SQL", "https://www.kaggle.com/learn/intro-to-sql"],
  "MySQL": ["Kaggle Learn: Intro to SQL", "https://www.kaggle.com/learn/intro-to-sql"],
  "PostgreSQL": ["PostgreSQL Tutorial", "https://www.postgresqltutorial.com/"],
  "MongoDB": ["MongoDB: Getting Started", "https://www.mongodb.com/docs/manual/tutorial/getting-started/"],
  "Machine Learning": ["Kaggle Learn: Intro to Machine Learning", "https://www.kaggle.com/learn/intro-to-machine-learning"],
  "scikit-learn": ["Kaggle Learn: Intro to Machine Learning", "https://www.kaggle.com/learn/intro-to-machine-learning"],
  "Deep Learning": ["Kaggle Learn: Intro to Deep Learning", "https://www.kaggle.com/learn/intro-to-deep-learning"],
  "PyTorch": ["PyTorch Tutorials", "https://pytorch.org/tutorials/"],
  "TensorFlow": ["TensorFlow Tutorials", "https://www.tensorflow.org/tutorials"],
  "Data Visualization": ["Kaggle Learn: Data Visualization", "https://www.kaggle.com/learn/data-visualization"],
  "Matplotlib": ["Kaggle Learn: Data Visualization", "https://www.kaggle.com/learn/data-visualization"],
  "Statistics": ["Khan Academy: Statistics & Probability", "https://www.khanacademy.org/math/statistics-probability"],
  "Power BI": ["Microsoft Learn: Power BI", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi"],
  "Excel": ["Microsoft Excel training", "https://support.microsoft.com/en-us/excel"],
  "Azure": ["Microsoft Learn: Azure", "https://learn.microsoft.com/en-us/training/azure/"],
  "AWS": ["AWS Skill Builder (free courses)", "https://explore.skillbuilder.aws/"],
  "Docker": ["Docker: Get Started", "https://docs.docker.com/get-started/"],
  "Kubernetes": ["Kubernetes Basics tutorial", "https://kubernetes.io/docs/tutorials/kubernetes-basics/"],
  "Git": ["Pro Git (free book)", "https://git-scm.com/book/en/v2"],
  "JavaScript": ["freeCodeCamp", "https://www.freecodecamp.org/learn/"],
  "TypeScript": ["TypeScript Handbook", "https://www.typescriptlang.org/docs/"],
  "HTML": ["MDN: Learn web development", "https://developer.mozilla.org/en-US/docs/Learn"],
  "CSS": ["MDN: Learn web development", "https://developer.mozilla.org/en-US/docs/Learn"],
  "React": ["react.dev: Learn React", "https://react.dev/learn"],
  "Next.js": ["Next.js Learn", "https://nextjs.org/learn"],
  "FastAPI": ["FastAPI Tutorial", "https://fastapi.tiangolo.com/tutorial/"],
  "Django": ["Django official tutorial", "https://docs.djangoproject.com/en/stable/intro/tutorial01/"],
  "LLMs": ["Hugging Face LLM Course", "https://huggingface.co/learn/llm-course"],
  "Generative AI": ["Hugging Face Learn", "https://huggingface.co/learn"],
  "NLP": ["Hugging Face LLM Course", "https://huggingface.co/learn/llm-course"],
  "Hugging Face": ["Hugging Face Learn", "https://huggingface.co/learn"],
  "LangChain": ["LangChain tutorials", "https://python.langchain.com/docs/tutorials/"],
  "Prompt Engineering": ["Prompt Engineering Guide", "https://www.promptingguide.ai/"],
  "n8n": ["n8n courses", "https://docs.n8n.io/courses/"],
  "Figma": ["Figma Help Center", "https://help.figma.com/hc/en-us"],
  "Google Analytics": ["Google Skillshop", "https://skillshop.withgoogle.com/"],
  "Digital Marketing": ["Google Digital Garage", "https://learndigital.withgoogle.com/"],
  "SEO": ["Google Digital Garage", "https://learndigital.withgoogle.com/"],
  "Agile": ["Atlassian Agile Coach", "https://www.atlassian.com/agile"],
  "Jira": ["Atlassian Agile Coach", "https://www.atlassian.com/agile"],
};

const youtube = (skill) => [
  `YouTube: ${skill} full course`,
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${skill} full course for beginners`)}`,
];

/**
 * Build a week-by-week plan for missing skills: required skills first, then nice-to-haves.
 * "Power BI or Tableau" style entries use the first skill that has a curated resource.
 */
export function buildRoadmap(missing, optionalMissing = [], maxWeeks = 6) {
  return [...missing.map((s) => ({ ...s, optional: false })), ...optionalMissing.map((s) => ({ ...s, optional: true }))]
    .slice(0, maxWeeks)
    .map((s, i) => {
      const options = s.name.split(" or ");
      const pick = options.find((o) => RESOURCES[o]) ?? options[0];
      const [title, url] = RESOURCES[pick] ?? youtube(pick);
      return {
        week: i + 1,
        skill: pick,
        optional: s.optional,
        resource: title,
        url,
        project: `Build a small project with ${pick} and add it to your resume's Projects section.`,
      };
    });
}
