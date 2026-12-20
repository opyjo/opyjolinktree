import type { AppCategory, AppStatus, Link } from "@/types/link";

export type AppLink = {
  id: string;
  name: string;
  url: string;
  repoName: string;
  repoUrl: string;
  description: string;
  category: AppCategory;
  status: AppStatus;
  language: "TypeScript" | "JavaScript";
  stack: string[];
  tag?: string;
  featured?: boolean;
  pushedAt: string;
  monogram: string;
  order: number;
};

export const PROFILE = {
  name: "Opeyemi Ojo",
  handle: "opyjo",
  title: "Opyjo Index",
  tagline: "Every live application, one source of truth.",
  bio: "Production web apps, developer tools, AI platforms, and client sites designed, built, and deployed on Vercel by Opeyemi Ojo.",
  location: "Canada",
  githubUrl: "https://github.com/opyjo",
  websiteUrl: "https://opyjodigital.vercel.app",
  portfolioUrl: "https://cosmic-portfolio-puce.vercel.app",
  blogUrl: "https://www.opyjo.com",
  avatarUrl: "https://avatars.githubusercontent.com/u/54722162?v=4",
  publicReposCount: 69,
};

/**
 * Curated Source of Truth registry for all 26 Vercel-hosted repositories
 * under github.com/opyjo. Used as the authoritative catalog, initial seed
 * for Firestore sync, and graceful fallback when Firestore is unavailable.
 */
export const appLinks: AppLink[] = [
  {
    id: "opyjodigital",
    name: "OpyjoDigital",
    url: "https://opyjodigital.vercel.app",
    repoName: "opyjodigital",
    repoUrl: "https://github.com/opyjo/opyjodigital",
    description:
      "Web design and development studio site crafting high-converting custom websites for small businesses, complete with an integrated AI chat widget.",
    category: "Client & Brand",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "TypeScript", "AI SDK", "Radix UI", "Vercel Analytics"],
    pushedAt: "2026-12-18",
    monogram: "OD",
    order: 0,
  },
  {
    id: "ontario_drivers_g1_test",
    name: "DriveTest Pro",
    url: "https://ontario-drivers-g1-test.vercel.app",
    repoName: "ontario_drivers_g1_test",
    repoUrl: "https://github.com/opyjo/ontario_drivers_g1_test",
    description:
      "Ontario G1 knowledge test preparation platform featuring MTO-based study guides, road sign drills, 40-question simulations, and AI explanations.",
    category: "Learning",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "Supabase", "OpenAI SDK", "Vitest"],
    pushedAt: "2026-12-15",
    monogram: "G1",
    order: 1,
  },
  {
    id: "ai-security-engineer-hub",
    name: "AI Security Engineer Hub",
    url: "https://ai-security-engineer-hub.vercel.app",
    repoName: "ai-security-engineer-hub",
    repoUrl: "https://github.com/opyjo/ai-security-engineer-hub",
    description:
      "26-week Senior AI & Product Security transition platform with interactive AI/AWS/MCP labs, AgentGuard blueprint, interview simulator, and job tracker.",
    category: "AI & Career",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS"],
    tag: "new",
    pushedAt: "2026-12-08",
    monogram: "AS",
    order: 2,
  },
  {
    id: "adaptive-engine-site",
    name: "Adaptive Engine",
    url: "https://adaptive-engine-site.vercel.app",
    repoName: "adaptive-engine-site",
    repoUrl: "https://github.com/opyjo/adaptive-engine-site",
    description:
      "Public product and developer site for the Adaptive Engine API—Ontario-aligned adaptive learning intelligence with interactive policy simulation.",
    category: "Products",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "TypeScript", "API Docs", "Interactive Sim"],
    pushedAt: "2026-12-08",
    monogram: "AE",
    order: 3,
  },
  {
    id: "irap-readiness-hub",
    name: "IRAP Readiness Hub",
    url: "https://irap-readiness-hub.vercel.app",
    repoName: "irap-readiness-hub",
    repoUrl: "https://github.com/opyjo/irap-readiness-hub",
    description:
      "Executive preparation workspace for the Adaptive Engine business case, technical architecture, R&D roadmap, and NRC IRAP advisor review.",
    category: "AI & Career",
    status: "internal",
    language: "TypeScript",
    stack: ["Next.js", "Drizzle ORM", "Mermaid", "jsPDF"],
    tag: "workspace",
    pushedAt: "2026-12-08",
    monogram: "IR",
    order: 4,
  },
  {
    id: "Ledger",
    name: "Ledger",
    url: "https://ledger-five-smoky.vercel.app",
    repoName: "Ledger",
    repoUrl: "https://github.com/opyjo/Ledger",
    description:
      "Cloud-synced personal calendar PWA with recurring events, day agenda panel, browser reminder alerts, and full iCal / JSON import & export.",
    category: "Products",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "Firebase", "Firestore", "PWA", "iCal"],
    tag: "pwa",
    pushedAt: "2026-12-08",
    monogram: "LG",
    order: 5,
  },
  {
    id: "awsnotes",
    name: "AWS Study Notes",
    url: "https://awsnotes.vercel.app",
    repoName: "awsnotes",
    repoUrl: "https://github.com/opyjo/awsnotes",
    description:
      "Full-stack AWS certification study companion with TipTap rich-text notes, screenshot uploads to S3, AI-assisted flashcards, and spaced repetition.",
    category: "Learning",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "AWS S3", "Anthropic SDK", "TipTap", "React Query"],
    pushedAt: "2026-12-08",
    monogram: "AW",
    order: 6,
  },
  {
    id: "BrainyBounce",
    name: "BrainyBounce",
    url: "https://brainy-bounce.vercel.app",
    repoName: "BrainyBounce",
    repoUrl: "https://github.com/opyjo/BrainyBounce",
    description:
      "Interactive kids quiz application powered end-to-end by Adaptive Engine and Supabase Postgres to adapt skill difficulty in real time.",
    category: "Products",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "Supabase", "Adaptive Engine", "TypeScript"],
    pushedAt: "2026-12-08",
    monogram: "BB",
    order: 7,
  },
  {
    id: "viewgrams",
    name: "Viewgrams",
    url: "https://viewgrams.vercel.app",
    repoName: "viewgrams",
    repoUrl: "https://github.com/opyjo/viewgrams",
    description:
      "Modern Mermaid diagram editor and viewer with real-time rendering backed by AWS Cognito, AppSync GraphQL, DynamoDB, and S3 SVG storage.",
    category: "Products",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "AWS Cognito", "AppSync", "DynamoDB", "S3"],
    pushedAt: "2026-11-30",
    monogram: "VG",
    order: 8,
  },
  {
    id: "montreal-french-companion",
    name: "Petit à Petit",
    url: "https://montreal-french-companion.vercel.app",
    repoName: "montreal-french-companion",
    repoUrl: "https://github.com/opyjo/montreal-french-companion",
    description:
      "Focused French grammar and nuance sidekick designed to sit alongside Duolingo lessons, explaining the rules behind everyday Quebec & standard French.",
    category: "Learning",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "Firebase", "TypeScript"],
    pushedAt: "2026-11-16",
    monogram: "PP",
    order: 9,
  },
  {
    id: "soliloq",
    name: "Still",
    url: "https://soliloq-swart.vercel.app",
    repoName: "soliloq",
    repoUrl: "https://github.com/opyjo/soliloq",
    description:
      "Private, writing-first thought space with distraction-free long-form editing, debounced autosave, sync status indicators, and offline draft recovery.",
    category: "Products",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "Supabase Auth", "Local Recovery", "TypeScript"],
    pushedAt: "2026-07-30",
    monogram: "ST",
    order: 11,
  },
  {
    id: "planning-poker",
    name: "Poker Plan",
    url: "https://planning-poker-nu-two.vercel.app",
    repoName: "planning-poker",
    repoUrl: "https://github.com/opyjo/planning-poker",
    description:
      "Streamlined online planning poker app enabling remote agile and Scrum teams to run fast, collaborative story-point estimation sessions.",
    category: "Products",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "React", "Radix UI", "TypeScript"],
    pushedAt: "2026-06-21",
    monogram: "PK",
    order: 12,
  },
  {
    id: "urlparser",
    name: "URL Explainer",
    url: "https://urlparser-sage.vercel.app",
    repoName: "urlparser",
    repoUrl: "https://github.com/opyjo/urlparser",
    description:
      "Clean single-page developer utility that dissects any URL into protocol, host, path, query parameters, and hash—explained in plain English.",
    category: "Utilities",
    status: "live",
    language: "JavaScript",
    stack: ["React", "JavaScript", "URL API"],
    pushedAt: "2026-02-27",
    monogram: "UR",
    order: 13,
  },
  {
    id: "opyjolinktree",
    name: "Opyjo Index",
    url: "https://opyjolinktree.vercel.app",
    repoName: "opyjolinktree",
    repoUrl: "https://github.com/opyjo/opyjolinktree",
    description:
      "This application registry—the single source of truth for every Vercel-hosted app by Opyjo, with search, category filters, and Firebase admin sync.",
    category: "Client & Brand",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js 16", "Firebase", "Firestore", "Tailwind CSS"],
    tag: "this app",
    pushedAt: "2026-02-16",
    monogram: "OI",
    order: 14,
  },
  {
    id: "newsfeed",
    name: "Newsfeed",
    url: "https://newsfeed-nine-psi.vercel.app",
    repoName: "newsfeed",
    repoUrl: "https://github.com/opyjo/newsfeed",
    description:
      "Event-driven RSS aggregator frontend powered by an AWS Lambda producer, EventBridge schedule, SQS queue, EC2 consumer, and DynamoDB storage.",
    category: "Utilities",
    status: "live",
    language: "TypeScript",
    stack: ["TypeScript", "AWS Lambda", "SQS", "DynamoDB"],
    pushedAt: "2026-02-14",
    monogram: "NF",
    order: 15,
  },
  {
    id: "weather-app",
    name: "Weather Dashboard",
    url: "https://weather-app-pink-nine-90.vercel.app",
    repoName: "weather-app",
    repoUrl: "https://github.com/opyjo/weather-app",
    description:
      "Personal weather dashboard displaying real-time forecasts, atmospheric metrics, and clean visual climate data for any city worldwide.",
    category: "Utilities",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "TypeScript", "Radix UI", "Tailwind CSS"],
    pushedAt: "2026-02-11",
    monogram: "WD",
    order: 16,
  },
  {
    id: "RCA-Law",
    name: "RCA Law",
    url: "https://rca-law.vercel.app",
    repoName: "RCA-Law",
    repoUrl: "https://github.com/opyjo/RCA-Law",
    description:
      "Client web presence for RCA Law, presenting legal services for families and individuals with clear practice areas and accessible navigation.",
    category: "Client & Brand",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "TypeScript", "Radix UI", "Tailwind CSS"],
    tag: "client",
    pushedAt: "2026-02-11",
    monogram: "RL",
    order: 17,
  },
  {
    id: "birthdaypics",
    name: "Mummy Ibk Gallery",
    url: "https://birthdaypics.vercel.app",
    repoName: "birthdaypics",
    repoUrl: "https://github.com/opyjo/birthdaypics",
    description:
      "Celebratory responsive masonry photo gallery showcasing 196 curated birthday photographs served from AWS S3 with optimized image delivery.",
    category: "Client & Brand",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "AWS S3", "TypeScript", "Masonry Grid"],
    pushedAt: "2026-02-06",
    monogram: "MI",
    order: 18,
  },
  {
    id: "PFMS-Generate-questions",
    name: "Past Questions Generator",
    url: "https://pfms-generate-questions.vercel.app",
    repoName: "PFMS-Generate-questions",
    repoUrl: "https://github.com/opyjo/PFMS-Generate-questions",
    description:
      "Exam practice generator creating tailored mock questions for Nigerian national examinations including WASSCE, NECO, JAMB, and BECE.",
    category: "Learning",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "TypeScript", "Radix UI"],
    pushedAt: "2025-12-18",
    monogram: "PQ",
    order: 19,
  },
  {
    id: "Leetcode-Problem-Tracker",
    name: "LeetCode Tracker",
    url: "https://leetcode-problem-tracker.vercel.app",
    repoName: "Leetcode-Problem-Tracker",
    repoUrl: "https://github.com/opyjo/Leetcode-Problem-Tracker",
    description:
      "Algorithm practice workspace with an embedded Python playground, spaced repetition scheduling, and cloud-synced progress via Supabase.",
    category: "Learning",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js 15", "React 19", "Supabase", "Python Playground"],
    pushedAt: "2025-12-18",
    monogram: "LC",
    order: 20,
  },
  {
    id: "Lead-gen",
    name: "Lead Gen",
    url: "https://lead-gen-seven-beta.vercel.app",
    repoName: "Lead-gen",
    repoUrl: "https://github.com/opyjo/Lead-gen",
    description:
      "Local business discovery and prospecting tool integrating Google Maps to identify leads, inspect locations, and build structured outreach lists.",
    category: "AI & Career",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "Google Maps API", "TypeScript", "Tailwind CSS"],
    pushedAt: "2025-12-16",
    monogram: "LD",
    order: 21,
  },
  {
    id: "cosmic-portfolio",
    name: "Cosmic Portfolio",
    url: "https://cosmic-portfolio-puce.vercel.app",
    repoName: "cosmic-portfolio",
    repoUrl: "https://github.com/opyjo/cosmic-portfolio",
    description:
      "Personal frontend engineering portfolio highlighting selected product work, technical skills, and interactive case studies.",
    category: "Client & Brand",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "TypeScript", "Framer / Radix UI"],
    pushedAt: "2025-12-16",
    monogram: "CP",
    order: 22,
  },
  {
    id: "FocusFlow",
    name: "FocusFlow",
    url: "https://focus-flow-zeta.vercel.app",
    repoName: "FocusFlow",
    repoUrl: "https://github.com/opyjo/FocusFlow",
    description:
      "Modern Pomodoro timer featuring focus, short break, and long break intervals, customizable durations, progress indicators, and light/dark themes.",
    category: "Utilities",
    status: "live",
    language: "TypeScript",
    stack: ["Next.js", "TypeScript", "Tailwind CSS"],
    pushedAt: "2025-12-15",
    monogram: "FF",
    order: 23,
  },
  {
    id: "pickflixx",
    name: "PickFlixx",
    url: "https://pickflixx.vercel.app",
    repoName: "pickflixx",
    repoUrl: "https://github.com/opyjo/pickflixx",
    description:
      "Movie discovery web app for browsing popular titles and curating personal Watchlist and Watched collections.",
    category: "Utilities",
    status: "live",
    language: "JavaScript",
    stack: ["React", "JavaScript", "Movies API"],
    pushedAt: "2025-11-08",
    monogram: "PX",
    order: 24,
  },
  {
    id: "opyjoestate",
    name: "Opyjo Estate",
    url: "https://opyjoestate.vercel.app",
    repoName: "opyjoestate",
    repoUrl: "https://github.com/opyjo/opyjoestate",
    description:
      "Early Next.js real estate listing and property browsing web application built as part of the foundational Opyjo project archive.",
    category: "Utilities",
    status: "legacy",
    language: "JavaScript",
    stack: ["Next.js", "JavaScript"],
    tag: "archive",
    pushedAt: "2022-02-23",
    monogram: "OE",
    order: 25,
  },
];

/**
 * Categories for apps that have no curated entry above, keyed by Vercel
 * project name, or by host for older links with no project behind them.
 * This only sets the category: it does not approve (publish) a new app.
 * A category chosen in the admin edit form still wins.
 */
export const CATEGORY_OVERRIDES: Record<string, AppCategory> = {
  // Data & Insights: the Canada public-data apps
  "canada-pulse": "Data & Insights",
  "canada-prices": "Data & Insights",
  "canada-job-market": "Data & Insights",
  "canada-economic-cycles": "Data & Insights",
  "canada-population-flows": "Data & Insights",
  "canada-business-survival": "Data & Insights",
  "canada-business-grants": "Data & Insights",
  "canada-real-estate-history": "Data & Insights",
  "canada-tutoring-market": "Data & Insights",
  "canadian-edtech-intelligence": "Data & Insights",
  "homes-vs-stocks": "Data & Insights",

  // Learning
  "kids-learn-ai": "Learning",
  brightwick: "Learning",
  northstem: "Learning",
  "canadian-citizenship-quiz-app": "Learning",
  "pmp-study-guide": "Learning",
  "blanking-active-vocabulary": "Learning",
  "mind-spark": "Learning",
  "v0-general-knowledge-app": "Learning",
  "v0-smart-teacher-platform": "Learning",

  // AI & Career
  "career-intelligence": "AI & Career",
  "frontend-interview": "AI & Career",
  "interview-helper": "AI & Career",
  "job-search-tracker": "AI & Career",
  "agency-job-finder": "AI & Career",
  "hybrid-advantage": "AI & Career",
  "v0-job-search-app": "AI & Career",
  "v0-job-search-app-one.vercel.app": "AI & Career",

  // Client & Brand: sites built for clients
  "v0-school-website": "Client & Brand",
  "v0-tax-accountant-website": "Client & Brand",
  "v0-felix-visual-studios-website": "Client & Brand",
};

/**
 * Apps pinned to the Flagships row, by Vercel project name. A pin set or
 * removed in the admin edit form still wins.
 */
export const FEATURED_PROJECTS: string[] = ["kids-learn-ai", "brightwick", "northstem"];

/** A link that is always listed though it isn't a project's production URL. */
export type ExtraLink = {
  id: string;
  name: string;
  url: string;
  description: string;
  category: AppCategory;
  order: number;
  /** Vercel project name to list this link right after (overrides order). */
  placeAfter?: string;
  tag?: string;
  featured?: boolean;
  monogram?: string;
  repoName?: string;
  repoUrl?: string;
  language?: string;
  stack?: string[];
};

/**
 * Extra links, such as a staging site on a branch domain. Edits saved in the
 * admin UI (matched by id or URL) still apply, including hiding.
 */
export const EXTRA_LINKS: ExtraLink[] = [
  {
    id: "kidslearnai-uat",
    name: "KidsLearnAI (UAT)",
    url: "https://uat.kidslearnai.ca",
    description:
      "Pre-release testing site for KidsLearnAI, deployed from the uat branch.",
    category: "Learning",
    order: 1,
    placeAfter: "kids-learn-ai",
    tag: "uat",
    featured: true,
    monogram: "KU",
    repoName: "kids_learn_ai",
    repoUrl: "https://github.com/opyjo/kids_learn_ai",
    stack: ["Next.js"],
  },
];

/**
 * Vercel projects kept off the index (duplicates and the like), by project
 * name. Showing one from the admin UI (eye button) still overrides this.
 */
export const HIDDEN_PROJECTS: string[] = [
  // Second deployment of MindSpark; the "mind-spark" project is the one listed.
  "v0-general-knowledge-app",
];

/**
 * Saved links kept off the index, by host. For links that aren't Vercel
 * projects, such as old entries whose site no longer exists. Showing one
 * from the admin UI still overrides this.
 */
export const HIDDEN_HOSTS: string[] = [
  // AWS Study tracker: its Vercel project was deleted, so the link is dead.
  "aws-study-tracker-beta.vercel.app",
];

export function getDefaultLinks(): Link[] {
  return appLinks.map((app) => {
    const timestamp = Date.parse(app.pushedAt) || Date.now();
    return {
      ...app,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });
}
