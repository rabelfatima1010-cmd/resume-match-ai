// Benchmark: 3 jobs x 28 fictional CVs, each pair hand-labelled for relevance BEFORE any system was run.
//   3 = strong fit · 2 = good fit with gaps · 1 = weak / partly relevant · 0 = not relevant
// Split: the Data Analyst job is the DEV set (used to choose ALPHA); the other two jobs are the
// held-out TEST set (never used for tuning). Six deliberately hard CVs are included, e.g.:
//   kashif_mehmood.pdf  keyword stuffing: data skills listed, but a sales career
//   hassan_rauf.pdf     paraphrase: a real analyst who uses different words (BigQuery, Looker Studio, R)
import { DEMO_JOB, DEMO_CVS } from "./demo.js";

const cv = (s) => s.trim();

export const JOBS = [
  { id: "data", split: "dev", title: DEMO_JOB.title, jd: DEMO_JOB.jd },
  {
    id: "frontend", split: "test", title: "Frontend Developer",
    jd: `Frontend Developer (Web team)

Requirements:
- 2+ years of experience building web apps with React and TypeScript
- Strong HTML, CSS and responsive design skills
- Experience integrating REST APIs
- Writing tests and using Git for version control
- Ability to work with designers in Figma and communicate clearly

Nice to have: Next.js, Tailwind CSS, Node.js, accessibility and performance optimization.`,
  },
  {
    id: "marketing", split: "test", title: "Digital Marketing Specialist",
    jd: `Digital Marketing Specialist

Requirements:
- 2+ years of experience running digital marketing campaigns
- Strong SEO and content writing skills
- Hands-on with Google Analytics and campaign reporting in Excel
- Experience managing social media marketing and paid ads
- Creative skills with Canva or Figma
- Strong communication skills

Nice to have: email marketing, CRM tools like HubSpot, basic data analysis.`,
  },
];

const EXTRA_CVS = [
  ["ahmed_siddiqui.pdf", cv(`
Ahmed Siddiqui
Senior Frontend Developer | Karachi | ahmed.siddiqui@example.com | 0300-0000113 | github.com/ahmed-demo

EXPERIENCE
Senior Frontend Developer, PayLane (Jan 2021 - Present)
- Built and maintained a React and TypeScript dashboard used by 30,000 merchants
- Integrated 20+ REST APIs and cut page load time by 45% with code splitting
- Wrote unit tests with Jest and React Testing Library, raising coverage to 80%
- Turned Figma designs into responsive pages and reviewed code for 4 developers
Frontend Developer, WebWorks (Jun 2019 - Dec 2020)
- Built marketing sites with Next.js and Tailwind CSS

SKILLS
React, TypeScript, JavaScript, Next.js, HTML, CSS, Tailwind CSS, REST APIs, Git, Figma, Communication

EDUCATION
BS Computer Science, Tech University (2019)`)],

  ["mahnoor_aslam.pdf", cv(`
Mahnoor Aslam
Frontend Developer | Lahore | mahnoor.aslam@example.com | 0300-0000114

EXPERIENCE
Frontend Developer, Appify (Aug 2024 - Present)
- Built React components for a food delivery web app
- Converted Figma screens into responsive HTML and CSS pages
- Connected forms and lists to the backend REST API
- Used Git and GitHub for daily work with the team

SKILLS
React, JavaScript, HTML, CSS, Bootstrap, REST APIs, Git, Figma, Teamwork

EDUCATION
BS Software Engineering, City University (2024)`)],

  ["saad_qureshi.pdf", cv(`
Saad Qureshi
Web Developer | Multan | saad.qureshi@example.com | 0300-0000115

EXPERIENCE
Web Developer, SiteCraft (Mar 2025 - Present)
- Built WordPress websites for small businesses
- Customised themes with PHP, HTML and CSS
- Set up contact forms and basic SEO plugins

SKILLS
WordPress, PHP, HTML, CSS, SEO

EDUCATION
BS Information Technology, Government College (2024)`)],

  ["rida_javaid.pdf", cv(`
Rida Javaid
UI/UX Designer | Islamabad | rida.javaid@example.com | 0300-0000116

EXPERIENCE
UI/UX Designer, Studio Nine (Feb 2022 - Present)
- Designed mobile and web app interfaces in Figma for 15 clients
- Ran user research interviews and usability tests with 60 users
- Built clickable prototypes and design systems
- Created social media visuals in Canva and Adobe Illustrator for client launches

SKILLS
Figma, UI/UX, User Experience, Canva, Adobe Illustrator, HTML, CSS, Communication

EDUCATION
BS Design, National College of Arts (2021)`)],

  ["talha_mirza.pdf", cv(`
Talha Mirza
Full Stack Developer | Lahore | talha.mirza@example.com | 0300-0000117 | github.com/talha-demo

EXPERIENCE
Full Stack Developer, CloudKart (May 2022 - Present)
- Built React frontends and Node.js (Express) REST APIs for an e-commerce platform
- Managed MongoDB databases and deployed services with Docker on AWS
- Wrote API tests and used Git with pull-request reviews

SKILLS
JavaScript, React, Node.js, Express.js, MongoDB, Docker, AWS, REST APIs, Git, HTML, CSS

EDUCATION
BS Computer Science, Engineering University (2022)`)],

  ["iqra_shah.pdf", cv(`
Iqra Shah
Digital Marketing Specialist | Karachi | iqra.shah@example.com | 0300-0000118

EXPERIENCE
Digital Marketing Specialist, StyleBox (Jan 2022 - Present)
- Planned and ran Meta and Google paid ad campaigns with a monthly budget of PKR 2M, at a 4x return
- Grew organic traffic by 70% through SEO and weekly blog content writing
- Built weekly campaign reports in Google Analytics and Excel for management
- Managed Instagram and Facebook pages with 120k followers
- Designed ad creatives and posts in Canva

SKILLS
Digital Marketing, SEO, Content Writing, Google Analytics, Excel, Social Media Marketing, Canva, Communication

EDUCATION
BBA Marketing, Business School (2021)`)],

  ["fahad_butt.pdf", cv(`
Fahad Butt
Social Media Coordinator | Lahore | fahad.butt@example.com | 0300-0000119

EXPERIENCE
Social Media Coordinator, FoodieSpot (Jun 2025 - Present)
- Posted daily content on Instagram and TikTok
- Made post designs in Canva
- Replied to customer comments and messages

SKILLS
Social Media, Canva, Content Writing

EDUCATION
BA Mass Communication, City College (2025)`)],

  ["laiba_haider.pdf", cv(`
Laiba Haider
Data Engineer | Islamabad | laiba.haider@example.com | 0300-0000122

EXPERIENCE
Data Engineer, StreamLine (Apr 2023 - Present)
- Built ETL data pipelines in Python and Spark processing 50M events a day
- Designed SQL data models in PostgreSQL for the analytics team
- Scheduled jobs on AWS and monitored data quality with automated checks
- Version-controlled pipeline code with Git

SKILLS
Python, SQL, Spark, ETL, PostgreSQL, AWS, Git, Linux

EDUCATION
BS Computer Science, Tech University (2023)`)],

  ["kashif_mehmood.pdf", cv(`
Kashif Mehmood
Sales Executive | Lahore | kashif.mehmood@example.com | 0300-0000120

EXPERIENCE
Sales Executive, PhoneHub (Mar 2021 - Present)
- Responsible for walk-in customer sales and daily targets
- Followed up with leads over phone and WhatsApp
- Helped organise store promotions

SKILLS
Python, SQL, Power BI, Tableau, Excel, Statistics, A/B testing, Git, Machine Learning, Data Analysis, Communication, Problem Solving, CRM

EDUCATION
BA, Government College (2020)`)],

  ["hassan_rauf.pdf", cv(`
Hassan Rauf
Insights Analyst | Islamabad | hassan.rauf@example.com | 0300-0000121

EXPERIENCE
Insights Analyst, TravelNest (Feb 2023 - Present)
- Wrote queries against our BigQuery warehouse to track bookings across 9 markets
- Built interactive reports in Looker Studio used by the commercial team
- Analysed pricing experiments in R and explained the results to non-technical managers
- Cleaned messy partner data feeds every week

SKILLS
R, BigQuery, Looker Studio, Spreadsheets, Experiment design

EDUCATION
BS Mathematics, Quaid University (2022)`)],

  ["zoya_kamal.pdf", cv(`
Zoya Kamal
Frontend Engineer | Lahore | zoya.kamal@example.com | 0300-0000123 | github.com/zoya-demo

EXPERIENCE
Frontend Engineer, EduPrime (Jul 2023 - Present)
- Develop the student portal in React, TypeScript and Next.js, used by 50,000 students
- Made the portal accessible (WCAG AA) and improved Lighthouse performance from 62 to 95
- Wrote component tests and Playwright end-to-end tests that run on every Git push
- Work daily with designers in Figma and present demos to stakeholders

SKILLS
React, TypeScript, Next.js, HTML, CSS, Tailwind CSS, REST APIs, Git, Figma, Communication

EDUCATION
BS Computer Science, University of Lahore (2023)`)],

  ["ammara_yousaf.pdf", cv(`
Ammara Yousaf
Growth Marketing Manager | Karachi | ammara.yousaf@example.com | 0300-0000124

EXPERIENCE
Growth Marketing Manager, FinPay (Mar 2021 - Present)
- Ran Google Ads and Meta paid campaigns that brought 200k app installs
- Led SEO and content writing strategy, ranking 40 keywords on page one
- Built email marketing journeys in HubSpot with a 32% open rate
- Reported campaign results weekly from Google Analytics and Excel dashboards
- Managed a team of 3 and the brand's social media marketing

SKILLS
Digital Marketing, SEO, Content Writing, Google Analytics, Excel, Social Media Marketing, HubSpot, Canva, Leadership, Communication

EDUCATION
MBA Marketing, Business Institute (2020)`)],
];

// Round 2 (added after round 1 showed the test jobs were too easy): two keyword-stuffing and two
// paraphrase CVs for the TEST jobs. Labels below were written before any system was run on them.
const HARD_TEST_CVS = [
  ["junaid_akhtar.pdf", cv(`
Junaid Akhtar
Customer Support Agent | Lahore | junaid.akhtar@example.com | 0300-0000125

EXPERIENCE
Customer Support Agent, SaaSly (Apr 2022 - Present)
- Answered customer tickets and live chats about billing and login problems
- Logged bug reports for the product team
- Helped write help-centre articles

SKILLS
React, TypeScript, Next.js, HTML, CSS, Tailwind CSS, REST APIs, Git, Figma, Communication

EDUCATION
BA English, City College (2021)`)],

  ["sana_iqbal.pdf", cv(`
Sana Iqbal
Frontend Developer | Karachi | sana.iqbal@example.com | 0300-0000126

EXPERIENCE
Frontend Developer, ShopLoop (Feb 2022 - Present)
- Build the customer storefront in Vue 3 and Nuxt, serving 1M visits a month
- Turn design mockups into responsive pages with SCSS and a shared component library
- Consume backend endpoints and handle loading and error states
- Write end-to-end tests with Cypress and review pull requests

SKILLS
Vue, JavaScript, SCSS, Cypress, Webpack

EDUCATION
BS Computer Science, Karachi University (2021)`)],

  ["waqas_ali.pdf", cv(`
Waqas Ali
Warehouse Supervisor | Faisalabad | waqas.ali@example.com | 0300-0000127

EXPERIENCE
Warehouse Supervisor, QuickShip (Jan 2021 - Present)
- Supervised 12 staff loading and unloading delivery trucks
- Kept stock counts and shift rosters
- Handled damaged-goods claims with suppliers

SKILLS
SEO, Google Analytics, Social Media Marketing, Content Writing, Canva, HubSpot, Digital Marketing, Excel

EDUCATION
Intermediate (FSc), Government College (2018)`)],

  ["hina_raza.pdf", cv(`
Hina Raza
Performance Marketer | Lahore | hina.raza@example.com | 0300-0000128

EXPERIENCE
Performance Marketer, GlowCo (Mar 2022 - Present)
- Ran paid campaigns on Meta and TikTok with a monthly budget of PKR 3M, at a 5x return on ad spend
- Grew organic search visibility, ranking our blog on page one for 25 beauty terms
- Wrote weekly blog articles and newsletters for 80k subscribers
- Tracked conversions in GA4 and shared weekly results with the founders
- Made ad creatives in Adobe Express

SKILLS
Paid social, GA4, Copywriting, Adobe Express, Klaviyo

EDUCATION
BBA, Business School (2021)`)],
];

export const BENCH_CVS = [...DEMO_CVS, ...EXTRA_CVS, ...HARD_TEST_CVS];
// The 4 round-2 CVs, so the benchmark can also report results on them alone.
export const HARD_FILES = HARD_TEST_CVS.map(([f]) => f);

// prettier-ignore
export const LABELS = {
  data: {
    "hira_baig_cv.pdf": 3, "usman_tariq_resume.pdf": 3, "daniyal_raza_resume.pdf": 3, "zainab_ali_resume.pdf": 3,
    "ayesha_khan.docx": 2, "sara_malik.pdf": 2, "maryam_iqbal_cv.pdf": 2, "bilal_ahmed_cv.pdf": 2, "laiba_haider.pdf": 2, "hassan_rauf.pdf": 2,
    "omar_farooq.pdf": 1, "hamza_sheikh_cv.txt": 1, "ali_hassan_cv.pdf": 1, "fatima_noor.pdf": 1, "iqra_shah.pdf": 1, "kashif_mehmood.pdf": 1, "ammara_yousaf.pdf": 1,
    "hina_raza.pdf": 1,
    "talha_mirza.pdf": 0, "ahmed_siddiqui.pdf": 0, "mahnoor_aslam.pdf": 0, "saad_qureshi.pdf": 0, "rida_javaid.pdf": 0, "fahad_butt.pdf": 0, "zoya_kamal.pdf": 0,
  },
  frontend: {
    "ahmed_siddiqui.pdf": 3, "zoya_kamal.pdf": 3,
    "mahnoor_aslam.pdf": 2, "talha_mirza.pdf": 2, "sana_iqbal.pdf": 2,
    "omar_farooq.pdf": 1, "saad_qureshi.pdf": 1, "rida_javaid.pdf": 1, "junaid_akhtar.pdf": 1,
  },
  marketing: {
    "iqra_shah.pdf": 3, "ammara_yousaf.pdf": 3, "hina_raza.pdf": 3,
    "hamza_sheikh_cv.txt": 2,
    "fahad_butt.pdf": 1, "kashif_mehmood.pdf": 1, "rida_javaid.pdf": 1,
  },
};
// Any CV not listed for a job is labelled 0.
export const labelOf = (jobId, file) => LABELS[jobId][file] ?? 0;
