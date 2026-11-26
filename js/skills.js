// Skill dictionary: display name -> aliases (lowercase). Grouped by category.
// Add your own skills here; the matcher picks them up automatically.
export const SKILLS = {
  "Programming": {
    "Python": ["python"], "JavaScript": ["javascript", "js", "es6"], "TypeScript": ["typescript"],
    "Java": ["java"], "C++": ["c++", "cpp"], "C#": ["c#", "csharp"], "Go": ["golang"],
    "Rust": ["rust"], "PHP": ["php"], "Ruby": ["ruby"], "Kotlin": ["kotlin"], "Swift": ["swift"],
    "R": ["r programming", "rstudio", "r language"], "Dart": ["dart"], "Bash": ["bash", "shell scripting"],
  },
  "Web & Mobile": {
    "HTML": ["html", "html5"], "CSS": ["css", "css3"], "React": ["react", "reactjs", "react.js"],
    "Next.js": ["next.js", "nextjs"], "Vue": ["vue", "vue.js", "vuejs"], "Angular": ["angular"],
    "Node.js": ["node.js", "nodejs"], "Express": ["express.js", "expressjs"],
    "Django": ["django"], "Flask": ["flask"], "FastAPI": ["fastapi"], "Laravel": ["laravel"],
    "Tailwind CSS": ["tailwind", "tailwindcss"], "Bootstrap": ["bootstrap"], "Flutter": ["flutter"],
    "React Native": ["react native"], "REST APIs": ["rest api", "rest apis", "restful"],
    "GraphQL": ["graphql"], "WordPress": ["wordpress"],
  },
  "Data & AI": {
    "Machine Learning": ["machine learning", "ml"], "Deep Learning": ["deep learning"],
    "NLP": ["nlp", "natural language processing"], "Computer Vision": ["computer vision", "opencv"],
    "Generative AI": ["generative ai", "genai", "gen ai"], "LLMs": ["llm", "llms", "large language models"],
    "Prompt Engineering": ["prompt engineering"], "RAG": ["rag", "retrieval augmented generation", "retrieval-augmented generation"],
    "AI Agents": ["ai agents", "ai agent", "agentic"], "LangChain": ["langchain"],
    "TensorFlow": ["tensorflow"], "PyTorch": ["pytorch"], "scikit-learn": ["scikit-learn", "sklearn"],
    "Pandas": ["pandas"], "NumPy": ["numpy"], "Matplotlib": ["matplotlib", "seaborn"],
    "Data Analysis": ["data analysis", "data analytics", "data analyst"], "Statistics": ["statistics", "statistical"],
    "Data Visualization": ["data visualization", "data visualisation"], "Power BI": ["power bi", "powerbi"],
    "Tableau": ["tableau"], "Excel": ["re:excel(?! +(?:at|in) )", "ms excel", "microsoft excel", "spreadsheets"],
    "Jupyter": ["jupyter"], "Hugging Face": ["hugging face", "huggingface", "transformers"],
    "ETL": ["etl", "data pipelines", "data pipeline"], "Spark": ["spark", "pyspark"],
    "n8n": ["n8n"], "Automation": ["automation", "workflow automation"],
  },
  "Databases": {
    "SQL": ["sql"], "MySQL": ["mysql"], "PostgreSQL": ["postgresql", "postgres"],
    "MongoDB": ["mongodb", "mongo"], "SQLite": ["sqlite"], "Redis": ["redis"],
    "Firebase": ["firebase", "firestore"], "Supabase": ["supabase"], "Vector Databases": ["vector database", "vector db", "pinecone", "chromadb", "faiss"],
  },
  "Cloud & DevOps": {
    "AWS": ["aws", "amazon web services"], "Azure": ["azure"], "Google Cloud": ["gcp", "google cloud"],
    "Docker": ["docker"], "Kubernetes": ["kubernetes", "k8s"], "CI/CD": ["ci/cd", "ci cd", "github actions", "jenkins"],
    "Git": ["git", "github", "gitlab"], "Linux": ["linux", "ubuntu"], "Vercel": ["vercel"],
    "Terraform": ["terraform"], "Microservices": ["microservices"],
  },
  "Design & Product": {
    "Figma": ["figma"], "UI/UX": ["ui/ux", "ux", "ui design", "user experience"], "Adobe Photoshop": ["photoshop"],
    "Adobe Illustrator": ["illustrator"], "Canva": ["canva"], "Agile": ["agile", "scrum", "kanban"],
    "Jira": ["jira"], "Product Management": ["product management", "product manager"],
  },
  "Business & Marketing": {
    "SEO": ["seo", "search engine optimization"], "Digital Marketing": ["digital marketing"],
    "Social Media Marketing": ["social media marketing", "social media"], "Content Writing": ["content writing", "copywriting"],
    "Google Analytics": ["google analytics"], "CRM": ["crm", "salesforce", "hubspot"],
    "Project Management": ["project management"], "Financial Analysis": ["financial analysis", "financial modeling"],
  },
  "Soft Skills": {
    "Communication": ["communication", "communicate"], "Teamwork": ["teamwork", "team player", "collaboration", "collaborate"],
    "Leadership": ["leadership", "led a team", "team lead"], "Problem Solving": ["problem solving", "problem-solving"],
    "Time Management": ["time management"], "Critical Thinking": ["critical thinking"],
  },
};
