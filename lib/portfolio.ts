/** Canonical portfolio content, shared by independent presentations. */
export const projects = [
    {
      num: "/01",
      title: "KADENCE",
      cat: "MUSIC • 3D UNIVERSE",
      desc: "Step into a living, breathing 3D universe of music where every artist and album becomes a world to explore.",
      highlights: ["3D universe", "artist", "album"],
      tags: ["REACT", "THREE.JS", "NEXT.JS"],
      status: "Live",
      year: "2026",
      link: "https://kadence-musicz.vercel.app/",
      github: "https://github.com/septilex",
      image: "/kadence-preview.png",
    },
    {
      num: "/02",
      title: "CARDIOVANTA",
      cat: "ML • HEALTHCARE",
      desc: "A containerized cardiovascular risk assessment platform with calibrated ML prediction. FastAPI serves the model while Next.js delivers the assessment experience.",
      highlights: ["cardiovascular risk assessment", "calibrated ML prediction", "FastAPI", "Next.js"],
      tags: ["NEXT.JS", "FASTAPI", "DOCKER"],
      status: "Live",
      year: "2026",
      link: "https://cardio-vanta-prod.vercel.app/CardioVanta",
      github: "https://github.com/septilex/CardioVanta",
      image: "/cardiovanta-preview.png",
    },
    {
      num: "/03",
      title: "VELARI",
      cat: "AI • GENERATIVE ART",
      desc: "An AI canvas that turns your imagination into mesmerizing, gallery-worthy generative art in real time.",
      highlights: ["AI canvas", "generative art", "real time"],
      tags: ["REACT", "OPENAI", "TAILWIND CSS"],
      status: "Live",
      year: "2026",
      link: "https://velari-dusky.vercel.app/",
      github: "https://github.com/septilex",
      image: "/velari-preview.png",
    },
    {
      num: "/04",
      title: "SKETCHDUEL",
      cat: "AI • GAMING",
      desc: "A real-time drawing duel where an AI watches your sketch and races to guess the secret word. Continuous vision, memory and voice turn the AI into a live game opponent.",
      highlights: ["real-time drawing duel", "guess the secret word", "vision, memory and voice"],
      tags: ["VANILLA JAVASCRIPT", "HTML/CSS", "GEMINI API"],
      status: "Live",
      year: "2026",
      link: "https://sketch-duel.vercel.app",
      github: "https://github.com/septilex/SketchDuel",
      image: "/sketchduel-preview.png",
    },
    {
      num: "/05",
      title: "DevMentor AI",
      cat: "AI • ENGINEERING ASSISTANT",
      desc: "An AI pair programmer that thinks like a senior engineer — auditing, architecting, and documenting your code at superhuman speed.",
      highlights: ["AI pair programmer", "senior engineer", "auditing, architecting, and documenting"],
      tags: ["NEXT.JS", "TYPESCRIPT", "OPENAI"],
      status: "Live",
      year: "2026",
      link: "https://devmentorr.vercel.app/",
      github: "https://github.com/septilex",
      image: "/devmentor-preview.png",
    },
    {
      num: "/06",
      title: "DevScore",
      cat: "AI • DEVELOPER ANALYSIS",
      desc: "The ultimate verdict on your code: scans your GitHub to reveal your true skill, growth, and developer DNA.",
      highlights: ["scans your GitHub", "skill, growth, and developer DNA"],
      tags: ["NEXT.JS", "GITHUB API", "AI"],
      status: "Live",
      year: "2026",
      link: "https://devscore-xi.vercel.app/",
      github: "https://github.com/septilex",
      image: "/devscore-preview.png",
    },
  ];
export const timeline = [
    {
      year: "2027",
      role: "Amazon Internship Goal",
      desc: "Aiming to enter large-scale engineering environments as a Java-focused developer while strengthening backend systems, scalability, and software engineering foundations through real-world experience.",
      side: "left",
      logoSrc: "/logos/amazon.svg",
      logoClass: "scale-100",
    },
    {
      year: "2032",
      role: "Aspiring Data Scientist at Google",
      desc: "Working toward contributing to intelligent systems, machine learning infrastructure, and large-scale data-driven technologies while expanding expertise in AI research, analytics, and generative systems.",
      side: "right",
      logoSrc: "/logos/google.svg",
      logoClass: "scale-[1.2]",
    },
    {
      year: "2037",
      role: "Independent LLM & Startup Vision",
      desc: "Aiming to build a proprietary large language model ecosystem and lead an AI startup focused on futuristic digital products, intelligent systems, and real-world business integrations.",
      side: "left",
    },
    {
      year: "2040",
      role: "Long-Term Mission",
      desc: "Building impactful AI-driven technologies that help people transform ideas into scalable realities while pushing the boundaries of intelligent systems and human-centered innovation.",
      side: "right",
    },
  ];
export const buildPillars = [
    {
      num: "01",
      title: "AI Products",
      desc: "Built DevMentor AI and KADENCE — applying LLMs, agents, and intelligent workflows to real products.",
      image: "/kadence-preview.png",
    },
    {
      num: "02",
      title: "Creative Technology",
      desc: "Created VELARI, combining generative AI, interaction design, and immersive digital experiences.",
      image: "/velari-preview.png",
    },
    {
      num: "03",
      title: "Developer Platforms",
      desc: "Built products focused on developer growth, mentorship, analysis, and productivity.",
      image: "/devscore-preview.png",
    },
    {
      num: "04",
      title: "Full-Stack Systems",
      desc: "Engineering complete products from frontend experiences to backend infrastructure and deployment.",
      image: "/devmentor-preview.png",
    }
  ];
export const capabilities = [
    { num: "01", title: "Full-Stack Development", desc: "End-to-end product engineering, from interface to infra." },
    { num: "02", title: "AI Integration", desc: "LLMs, RAG, agents, and intelligent product layers." },
    { num: "03", title: "Backend Systems", desc: "Resilient, scalable APIs and real-time pipelines." },
    { num: "04", title: "UI / UX Engineering", desc: "Cinematic interfaces with motion-rich micro-interactions." },
    { num: "05", title: "API Development", desc: "Clean REST & GraphQL contracts built to last." },
    { num: "06", title: "Cloud & Deployment", desc: "Vercel, AWS, Docker — shipping confidently." },
    { num: "07", title: "Database Architecture", desc: "Designing schemas that scale with the product." },
    { num: "08", title: "Performance Optimization", desc: "Sub-second experiences, every load, every device." },
  ];
export type Credential = {
  id: string;
  tickerLabel: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
  skills: string[];
  imageSrc: string;
  verifyUrl?: string;
};
export const CREDENTIALS: Credential[] = [
  {
    id: "google-ai-pro",
    tickerLabel: "Google AI Professional",
    title: "Google AI Professional Certificate",
    issuer: "Google Career Certificates",
    date: "June 7, 2026",
    description: "Demonstrated fluency in AI, completing 7 courses on applying AI to brainstorming, research, communication, content creation, data analysis, and coding. Built a portfolio of 20+ artifacts using AI, vibe-coded a custom AI solution, and leveraged AI tools responsibly to solve real workplace challenges.",
    skills: ["AI Fundamentals", "Brainstorming & Planning", "Research & Insights", "Content Creation", "Data Analysis", "App Building"],
    imageSrc: "/certifications/Google AI.jpg",
    verifyUrl: "https://www.linkedin.com/in/prajit-balaji-kalidindi-2b706a36a/overlay/Certifications/559499110/treasury/?profileId=ACoAAFt9SysBUj6heYrOZ1_DwJZQvMEbJs3izAg"
  },
  {
    id: "google-ai-essentials",
    tickerLabel: "Google AI Essentials",
    title: "Google AI Essentials",
    issuer: "Google Career Certificates",
    date: "May 30, 2026",
    description: "Competent in using AI tools responsibly and improving productivity across workflows. Completed hands-on practice designed to build AI skills, maximize productivity, and discover the art of prompting.",
    skills: ["Introduction to AI", "Maximize Productivity", "Art of Prompting", "Responsible AI"],
    imageSrc: "/certifications/Google AI Essentials.jpg",
    verifyUrl: "https://www.linkedin.com/in/prajit-balaji-kalidindi-2b706a36a/overlay/Certifications/51308577/treasury/?profileId=ACoAAFt9SysBUj6heYrOZ1_DwJZQvMEbJs3izAg"
  },
  {
    id: "nvidia-prompt-eng",
    tickerLabel: "Prompt Engineering",
    title: "Building LLM Applications With Prompt Engineering",
    issuer: "NVIDIA",
    date: "May 25, 2026",
    description: "Demonstrated competence in the completion of Building LLM Applications With Prompt Engineering. Validated skills in interacting with Large Language Models and crafting effective prompts for complex AI applications.",
    skills: ["LLMs", "Prompt Engineering", "AI Application Development"],
    imageSrc: "/certifications/NVIDIA Prompt Engineering.jpg",
    verifyUrl: "https://www.linkedin.com/in/prajit-balaji-kalidindi-2b706a36a/overlay/Certifications/1935341866/treasury/?profileId=ACoAAFt9SysBUj6heYrOZ1_DwJZQvMEbJs3izAg"
  },
  {
    id: "nvidia-gen-ai",
    tickerLabel: "Generative AI",
    title: "Generative AI Explained",
    issuer: "NVIDIA",
    date: "May 25, 2026",
    description: "Demonstrated competence in the core concepts of Generative AI, understanding how these models are built, trained, and deployed to solve complex real-world problems.",
    skills: ["Generative AI", "Deep Learning Concepts", "AI Workflows"],
    imageSrc: "/certifications/NVIDIA Generative AI.jpg",
    verifyUrl: "https://www.linkedin.com/in/prajit-balaji-kalidindi-2b706a36a/overlay/Certifications/1935582351/treasury/?profileId=ACoAAFt9SysBUj6heYrOZ1_DwJZQvMEbJs3izAg"
  },
  {
    id: "jpmc-swe",
    tickerLabel: "Software Engineering",
    title: "Software Engineering Job Simulation",
    issuer: "JPMorgan Chase & Co. (Forage)",
    date: "May 29, 2026",
    description: "Completed practical tasks in a simulated corporate environment, gaining hands-on experience in project setup, systems integration, and backend API development.",
    skills: ["Project Setup", "Kafka Integration", "H2 Integration", "REST API", "Java Backend"],
    imageSrc: "/certifications/JP Morgan Job Simulation Kafka and Java.jpg",
    verifyUrl: "https://www.linkedin.com/in/prajit-balaji-kalidindi-2b706a36a/overlay/Certifications/1935994035/treasury/?profileId=ACoAAFt9SysBUj6heYrOZ1_DwJZQvMEbJs3izAg"
  }
];
export type ExpertiseCategoryData = {
  title: string;
  description: string;
  skills: string[];
};
export const EXPERTISE_DATA: ExpertiseCategoryData[] = [
  {
    title: "AI & Intelligent Systems",
    description:
      "Building intelligent systems that learn, adapt, and solve real problems.",
    skills: [
      "OpenAI",
      "LLMs",
      "RAG",
      "AI Agents",
      "Prompt Engineering",
      "AI Workflows",
    ],
  },
  {
    title: "Frontend Engineering",
    description:
      "Crafting end-to-end products with modern frameworks and clean architecture.",
    skills: [
      "React",
      "Next.js",
      "TypeScript",
      "Three.js / R3F",
      "Framer Motion",
      "Tailwind CSS",
    ],
  },
  {
    title: "Backend & Infrastructure",
    description:
      "Designing resilient, scalable systems from APIs to deployment pipelines.",
    skills: [
      "Node.js",
      "Express.js",
      "FastAPI",
      "MongoDB",
      "PostgreSQL",
      "REST APIs"
    ],
  },
  {
    title: "UI/UX & Creative Engineering",
    description:
      "Blending art with technology to build experiences people remember.",
    skills: [
      "Figma",
      "Framer Motion",
      "GSAP",
      "Three.js",
      "React Three Fiber",
      "GLSL Shaders",
    ],
  },
];
export const heroStats: { value: string; label: string; accent?: boolean }[] = [
  { value: "12+", label: "Projects Shipped" },
  { value: "3", label: "Years Building" },
  { value: "∞", label: "Curiosity", accent: true },
];
export const portfolioStats = [
  { value: "10+", label: "PROJECTS BUILT" },
  { value: "3", label: "AI MODELS" },
  { value: "2+", label: "YEARS CODING" },
  { value: "500+", label: "COMMITS" },
  { value: "96.8%", label: "MODEL ACCURACY" },
  { value: "∞", label: "COFFEE ☕" },
];
export const roles = [
  "Full Stack Developer",
  "ML Engineer",
  "React Developer",
  "UI/UX Enthusiast",
];
export const tickerItems = [
  "REACT",
  "NEXT.JS",
  "TYPESCRIPT",
  "PYTHON",
  "LLMS",
  "RAG",
  "GEN AI",
  "CLOUD",
  "FULL STACK",
  "NODE.JS",
  "DOCKER",
  "AWS",
  "OPENAI",
  "PROMPT ENGINEERING",
  "AI AGENTS",
  "REST APIS",
  "POSTGRESQL",
  "MONGODB",
  "© 2026 PRAJIT BALAJI",
  "SCROLL TO EXPLORE",
];
export const biography = [
  [
    "I'm",
    " ",
    "Prajit Balaji K",
    " ",
    "— a 3rd-year B.Tech CSE",
    " ",
    "(AI & Future Technologies)",
    " ",
    "student at",
    " ",
    "SRM University – AP",
    "."
  ],
  [
    "I build AI-powered products and am deeply passionate about",
    " ",
    "Generative AI",
    " and",
    " ",
    "LLMs",
    " — understanding how they work, experimenting with them, and shipping intelligent digital experiences."
  ],
  [
    "I turn ideas into real-world products through",
    " ",
    "full-stack engineering",
    ", AI tooling, and design systems that feel as good as they perform."
  ],
  [
    "Outside of code, I obsess over new tech, build immersive UI/UX, and constantly push myself to learn faster and ship smarter."
  ]
];
export const backgroundRecords = [
  {
    "title": "SRM University AP",
    "organization": "B.Tech Computer Science",
    "description": "AI & Future Technologies",
    "metricLabel": "CGPA",
    "metric": "8.92",
    "location": "Amaravati, Andhra Pradesh",
    "dates": "2024 – Present"
  },
  {
    "title": "Geethanjali Olympiad School",
    "organization": "CBSE",
    "description": "Physics • Chemistry • Biology",
    "metricLabel": "Percentage",
    "metric": "93%",
    "location": "Greater Bengaluru, Karnataka",
    "dates": "2022 – 2024"
  },
  {
    "title": "Google Student Ambassador",
    "organization": "Google Student Ambassadors (India)",
    "description": "Selected to drive Google Gemini AI awareness across campus. Organized workshops, technical sessions, and community events centered around AI, cloud computing, and emerging technologies.",
    "metricLabel": "Duration",
    "metric": "3 MONTHS",
    "location": "Andhra Pradesh, India · Remote",
    "dates": "May 2026 – Jul 2026"
  },
  {
    "title": "Data Analyst Intern",
    "organization": "Unified Mentor",
    "description": "Worked on logistics optimization for Nassau Candy Distributor, analyzing shipping routes, lead-time predictions, factory relocation recommendations, and business intelligence.",
    "metricLabel": "Duration",
    "metric": "2 MONTHS",
    "location": "Greater Bengaluru Area · Remote",
    "dates": "Jun 2026 – Jul 2026"
  }
];
export const identity = { name: "Prajit Balaji", fullName: "Prajit Balaji K", title: "Full-Stack AI Engineer", intro: "Creating futuristic digital experiences.", resume: "/Prajit_Balaji_Resume.pdf", portrait: "/portrait/My Portrait White Shirt.png", logo: "/pb_logo.jpg", email: "prajitk299@gmail.com", github: "https://github.com/septilex", linkedin: "https://www.linkedin.com/in/prajit-balaji-kalidindi-2b706a36a/", instagram: "https://www.instagram.com/_prajitbalaji_/" };
