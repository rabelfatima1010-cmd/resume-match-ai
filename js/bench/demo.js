// Fictional demo data: one job and 12 candidates (names, emails and phones are made up).
export const DEMO_JOB = {
  title: "Data Analyst",
  jd: `Data Analyst (Analytics team)

NovaMart is hiring a Data Analyst to turn sales and customer data into decisions.

Requirements:
- 2+ years of experience in data analysis using Python and SQL
- Experience building dashboards in Power BI or Tableau
- Strong Excel skills
- Ability to present insights clearly to non-technical stakeholders
- Understanding of statistics and A/B testing
- Experience with Git for version control
- Strong communication and problem solving skills

Nice to have: machine learning, AWS, experience with LLMs or Generative AI tools.`,
};

const cv = (s) => s.trim();

export const DEMO_CVS = [
  ["hira_baig_cv.pdf", cv(`
Hira Baig
Senior Data Analyst | Karachi | hira.baig@example.com | 0300-0000101 | linkedin.com/in/hira-baig-demo

SUMMARY
Data analyst with 5+ years of experience in retail analytics, dashboards and experimentation.

EXPERIENCE
Data Analyst, ShopSphere (Mar 2022 - Present)
- Built 15 Power BI dashboards used by 40 managers, cutting weekly reporting time by 60%
- Wrote SQL queries and Python (Pandas) pipelines over 20M sales records
- Designed and analysed A/B tests on pricing that raised conversion by 8%
- Presented monthly insights to the leadership team
Junior Analyst, Retail Insights Co (Jan 2021 - Feb 2022)
- Automated Excel reports with Python, saving 10 hours per week
- Used Git for version control of all analysis code

SKILLS
Python, Pandas, SQL, Power BI, Excel, Statistics, A/B testing, Git, Machine Learning, Communication, Problem Solving

EDUCATION
BS Economics, Institute of Business Studies (2020)`)],

  ["usman_tariq_resume.pdf", cv(`
Usman Tariq
Data Analyst | Lahore | usman.tariq@example.com | 0300-0000102 | github.com/usman-demo

EXPERIENCE
Data Analyst, FinEdge (Jun 2021 - Present)
- Built Tableau dashboards for loan performance across 12 branches
- Wrote complex SQL in PostgreSQL and Python scripts for data cleaning
- Ran statistical analysis and A/B tests on marketing campaigns
- Deployed reports on AWS and trained a churn model with scikit-learn (85% accuracy)

PROJECTS
- LLM-powered report summariser using Generative AI tools

SKILLS
Python, SQL, PostgreSQL, Tableau, Excel, Statistics, Git, AWS, Machine Learning, LLMs, Communication

EDUCATION
MSc Data Science, City University (2021)`)],

  ["ayesha_khan.docx", cv(`
Ayesha Khan
Junior Data Analyst | Lahore | ayesha.khan@example.com | 0300-0000103

SUMMARY
Data analyst with 2 years of experience turning raw data into clear reports.

EXPERIENCE
Data Analyst Intern, RetailCo (Jun 2024 - Present)
- Cleaned and analysed sales data for 120 stores using Python and Pandas
- Wrote SQL queries in MySQL to pull weekly performance numbers
- Created monthly reports and charts for the management team, cutting reporting time by 40%
- Presented findings to managers and worked closely with the marketing team

SKILLS
Python, Pandas, SQL, MySQL, Excel, Machine Learning, Git, Communication, Teamwork

EDUCATION
BS Computer Science, University of the Punjab (2024)`)],

  ["bilal_ahmed_cv.pdf", cv(`
Bilal Ahmed
Business Intelligence Analyst | Islamabad | bilal.ahmed@example.com | 0300-0000104

EXPERIENCE
BI Analyst, Telecomly (Feb 2020 - Present)
- Built and maintained 30+ Power BI dashboards for revenue and churn
- Advanced Excel modelling and SQL Server reporting
- Presented KPIs to directors every month

SKILLS
Power BI, SQL, Excel, Data Visualization, Communication, Leadership

EDUCATION
BBA, National Business School (2019)`)],

  ["sara_malik.pdf", cv(`
Sara Malik
Data Scientist | Karachi | sara.malik@example.com | 0300-0000105 | github.com/sara-demo

EXPERIENCE
Data Scientist, HealthAI Labs (Aug 2022 - Present)
- Trained deep learning models in PyTorch and TensorFlow for medical image classification
- Built NLP pipelines with Hugging Face transformers and LLMs
- Wrote Python and SQL to prepare training data, tracked code with Git
- Ran statistical analysis of model results

SKILLS
Python, PyTorch, TensorFlow, Deep Learning, NLP, LLMs, Generative AI, SQL, Statistics, Git, AWS

EDUCATION
MS Artificial Intelligence, Tech University (2022)`)],

  ["hamza_sheikh_cv.txt", cv(`
Hamza Sheikh
Marketing Executive | Lahore | hamza.sheikh@example.com | 0300-0000106

EXPERIENCE
Marketing Executive, BrandHouse (Jan 2022 - Present)
- Responsible for social media campaigns and content calendars
- Worked on SEO and Google Analytics reports
- Helped with event planning

SKILLS
Digital Marketing, SEO, Social Media Marketing, Google Analytics, Canva, Excel, Communication

EDUCATION
BBA Marketing, City College (2021)`)],

  ["zainab_ali_resume.pdf", cv(`
Zainab Ali
Data Analyst | Faisalabad | zainab.ali@example.com | 0300-0000107

EXPERIENCE
Data Analyst, AgriData (Sep 2021 - Present)
- Analysed crop and sales data with Python, Pandas and SQL
- Built Power BI dashboards for 6 regional teams
- Used statistics to forecast demand, improving stock planning by 15%
- Presented insights to non-technical farm managers in plain language

SKILLS
Python, Pandas, SQL, Power BI, Excel, Statistics, Communication, Problem Solving

EDUCATION
BS Statistics, Agriculture University (2021)`)],

  ["omar_farooq.pdf", cv(`
Omar Farooq
Software Engineer | Rawalpindi | omar.farooq@example.com | 0300-0000108 | github.com/omar-demo

EXPERIENCE
Backend Developer, CodeCraft (Jul 2019 - Present)
- Developed REST APIs with Node.js and Express
- Managed PostgreSQL and MongoDB databases
- Set up Docker and CI/CD pipelines with GitHub Actions on AWS

SKILLS
JavaScript, TypeScript, Node.js, PostgreSQL, MongoDB, Docker, AWS, Git, SQL

EDUCATION
BS Software Engineering, Engineering University (2019)`)],

  ["maryam_iqbal_cv.pdf", cv(`
Maryam Iqbal
Data Analyst | Multan | maryam.iqbal@example.com | 0300-0000109

EXPERIENCE
Data Analyst, EduStats (Mar 2023 - Present)
- Responsible for weekly Excel reports on student results
- Wrote SQL queries for the admissions team
- Made Tableau charts for the annual report

SKILLS
Excel, SQL, Tableau, Statistics, Teamwork

EDUCATION
BS Mathematics, Women's University (2022)`)],

  ["daniyal_raza_resume.pdf", cv(`
Daniyal Raza
Analytics Engineer | Karachi | daniyal.raza@example.com | 0300-0000110 | linkedin.com/in/daniyal-demo

EXPERIENCE
Analytics Engineer, LogiTrack (Jan 2020 - Present)
- Built ETL data pipelines in Python and SQL on AWS processing 5M records a day
- Created Power BI and Tableau dashboards for operations, used by 200 staff
- Designed A/B tests and statistical models for delivery time prediction
- Mentored 3 junior analysts and presented results to the COO
Data Analyst, ParcelPro (Jun 2018 - Dec 2019)
- Automated Excel reporting with Python, saving 12 hours per week

SKILLS
Python, SQL, ETL, AWS, Power BI, Tableau, Excel, Statistics, Machine Learning, Git, Leadership, Communication

EDUCATION
BS Computer Science, Tech University (2018)`)],

  ["fatima_noor.pdf", cv(`
Fatima Noor
Fresh Graduate | Peshawar | fatima.noor@example.com | 0300-0000111

PROJECTS
- Final year project: sales dashboard in Power BI using a public dataset
- Python and Pandas analysis of city weather data

SKILLS
Python, Pandas, Power BI, Excel, Communication

EDUCATION
BS Computer Science, Frontier University (2025)`)],

  ["ali_hassan_cv.pdf", cv(`
Ali Hassan
Accountant | Lahore | ali.hassan@example.com | 0300-0000112

EXPERIENCE
Accountant, TradeLink (May 2019 - Present)
- Prepared monthly financial statements in Excel
- Handled payroll and vendor payments
- Helped with audits

SKILLS
Excel, Financial Analysis, Communication

EDUCATION
BCom, Commerce College (2018)`)],
];
