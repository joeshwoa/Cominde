import {
  outboundLinks,
  type ClientCase,
  type OutboundLink,
  type Product,
} from "@/lib/types";

/**
 * Marketing content for product / client detail pages.
 *
 * Name, description, icon and outbound links come from Supabase (products /
 * clients). Everything else (tagline, features, timeline, screenshots) lives
 * here, keyed by slug, so detail pages work without a schema change.
 *
 * ⚠️ Items flagged `placeholder: true` use generic copy and must be replaced
 * with real facts by the Cominde team.
 */

/** Apple App Store listing for aipt (override with NEXT_PUBLIC_AIPT_APP_STORE_URL). */
export const AIPT_APP_STORE_URL = process.env.NEXT_PUBLIC_AIPT_APP_STORE_URL ||
  "https://apps.apple.com/us/app/aipt-your-smart-coach/id6787019291";

export type ShowcaseFeature = { title: string; body: string };
export type ShowcaseStep = { label: string; title: string; body: string };

export type Showcase = {
  tagline: string;
  features: ShowcaseFeature[];
  timeline: ShowcaseStep[];
  /** Public paths, e.g. /showcase/aipt/home.png (drop files in /public/showcase/<slug>/). */
  screens: string[];
  extraLinks: OutboundLink[];
  /** True while features/timeline are generic stand-in copy. */
  placeholder: boolean;
};

const productTimeline: ShowcaseStep[] = [
  { label: "01", title: "Discovery", body: "Defined the problem, the audience and what success looks like." },
  { label: "02", title: "Design", body: "Shaped the brand, flows and interface into a clear prototype." },
  { label: "03", title: "Build", body: "Engineered the product end to end with a focus on speed and reliability." },
  { label: "04", title: "Launch", body: "Shipped to real users on the web and app stores." },
  { label: "05", title: "Grow", body: "Iterating on feedback with continuous releases." },
];

const clientTimeline: ShowcaseStep[] = [
  { label: "01", title: "Kick-off", body: "Aligned on goals, scope and the team working side by side." },
  { label: "02", title: "Design", body: "Product design and UX validated with the client's stakeholders." },
  { label: "03", title: "Engineering", body: "Built and integrated with the client's existing systems." },
  { label: "04", title: "Delivery", body: "Released, handed over and supported after launch." },
];

const generic: Showcase = {
  tagline: "",
  features: [
    { title: "Designed for clarity", body: "A focused interface that gets people to the outcome fast." },
    { title: "Built to scale", body: "Modern, reliable engineering that grows with usage." },
    { title: "Cross-platform", body: "Consistent experience across web, iOS and Android." },
    { title: "Secure by default", body: "Privacy and data protection considered from day one." },
  ],
  timeline: productTimeline,
  screens: [],
  extraLinks: [],
  placeholder: true,
};

const byPrefix: { match: string; data: Partial<Showcase> }[] = [
  {
    match: "aipt",
    data: {
      tagline: "AI-powered tools in your pocket.",
      features: [
        { title: "AI assistance", body: "Smart help for everyday tasks, available instantly." },
        { title: "Native mobile app", body: "Fast and polished on iPhone, with an Apple App Store listing." },
        { title: "Simple by design", body: "A clean interface that gets out of the way." },
        { title: "Private & secure", body: "Built with user privacy in mind." },
      ],
      extraLinks: [
        AIPT_APP_STORE_URL
          ? { type: "app_store", url: AIPT_APP_STORE_URL }
          : { type: "app_store", status: "coming_soon" },
      ],
    },
  },
  {
    match: "polymynd",
    data: {
      tagline: "One memory and one toolbox for all your AIs.",
      features: [
        { title: "Shared memory", body: "What one AI learns, every connected AI knows." },
        { title: "Connected accounts", body: "Bring your apps and services into every assistant." },
        { title: "Work board", body: "Tasks and progress that any AI can pick up where another stopped." },
        { title: "Skills & rules", body: "Your answer rules and expert skills applied consistently." },
        { title: "Web & iOS", body: "Use it in the browser and on your iPhone." },
      ],
    },
  },
  {
    match: "syntaxseat",
    data: {
      tagline: "Run coding exams with confidence.",
      features: [
        { title: "Exam spaces", body: "Create classrooms, enroll participants and manage access." },
        { title: "Question bank", body: "Build exams with mixed question types and sections." },
        { title: "Live monitoring", body: "Follow attempts in real time and intervene when needed." },
        { title: "Safe Exam Browser", body: "Optional lockdown support for secure assessments." },
        { title: "Grading & analytics", body: "Grade answers, review timelines and analyze results." },
      ],
    },
  },
  {
    match: "fixer",
    data: {
      tagline: "Auto services in Cairo, made simple.",
      timeline: clientTimeline,
      features: [
        { title: "Service booking", body: "Find and book auto services in a few taps." },
        { title: "Mobile apps", body: "Customer experience on Android and iOS." },
        { title: "Operations tools", body: "Back-office tooling to run day-to-day work." },
        { title: "Local focus", body: "Built for how people in Cairo get their cars fixed." },
      ],
    },
  },
  {
    match: "vezeeta",
    data: {
      tagline: "CRM tooling for a leading healthcare platform.",
      timeline: clientTimeline,
      features: [
        { title: "Customer management", body: "One place to track and manage customer interactions." },
        { title: "Workflow automation", body: "Less manual work for operations teams." },
        { title: "Reporting", body: "Clear visibility across teams and activities." },
        { title: "Integration", body: "Designed to fit the client's existing systems." },
      ],
    },
  },
];

export function getShowcase(slug: string, kind: "product" | "client"): Showcase {
  const hit = byPrefix.find((e) => slug.toLowerCase().startsWith(e.match));
  const base: Showcase =
    kind === "client" ? { ...generic, timeline: clientTimeline } : generic;
  if (!hit) return base;
  return { ...base, ...hit.data, placeholder: true };
}

/** DB links plus showcase extras; extras are dropped when the DB already has that link type. */
export function detailLinks(
  item: Pick<Product | ClientCase, "links" | "url">,
  showcase: Showcase,
): OutboundLink[] {
  const base = outboundLinks(item);
  const extra = showcase.extraLinks.filter((l) => {
    const existing = base.find((b) => b.type === l.type);
    return !existing || (existing.status === "coming_soon" && !!l.url);
  });
  const filtered = base.filter(
    (b) => !(b.status === "coming_soon" && extra.some((e) => e.type === b.type && e.url)),
  );
  return [...filtered, ...extra];
}
