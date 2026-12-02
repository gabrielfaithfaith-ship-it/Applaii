/**
 * Marketing and navigation copy lives here. Components consume this data;
 * they do not own product language.
 */
export const siteConfig = {
  brand: {
    name: "Applaii",
    tagline: "AI-powered career assistance",
    positioning: "Understand your experience. Compare a real role. Make a clearer next move.",
    description:
      "Applaii turns your CV and the jobs you are targeting into evidence-based feedback you can read, question and copy.",
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "support@applaii.com",
  },

  nav: [
    { label: "Free tools", href: "/free" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Capabilities", href: "/features" },
    { label: "Pricing", href: "/pricing" },
    { label: "About", href: "/about" },
  ],

  hero: {
    eyebrow: "Career assistance with evidence",
    title: "Know what your CV says. See what a role asks for.",
    description:
      "Upload a CV, get a grounded AI review, ask follow-up questions, compare a job description and generate a cover letter — without creating an account.",
    primaryCta: "Open the free tools",
    secondaryCta: "See how it works",
    footnote: "No signup, no card. Temporary session with automatic deletion.",
  },

  proof: {
    label: "Built for people at a decision point",
    items: ["Students and graduates", "Active job seekers", "Working professionals", "Career changers"],
  },

  problem: {
    eyebrow: "The problem",
    title: "Career advice is everywhere. Evidence is not.",
    description:
      "Generic tips cannot tell you what your own CV communicates or which requirements of a real role you already meet. Applaii connects the two documents you already have.",
    points: [
      {
        title: "Generic guidance",
        body: "Advice that could apply to anyone rarely helps you decide anything.",
      },
      {
        title: "Unclear fit",
        body: "Job descriptions list requirements but do not show which of your strengths already meet them.",
      },
      {
        title: "Uncopyable work",
        body: "Feedback trapped in a chat is hard to use. Every Applaii result can be copied or downloaded.",
      },
    ],
  },

  steps: {
    eyebrow: "How it works",
    title: "From your CV to a clear next step",
    description: "Four connected tools in one temporary session. Each result stays visible while you use the next.",
    items: [
      {
        title: "Upload your CV",
        body: "PDF or DOCX files are parsed on the server. The AI reads the extracted text and cites it in every finding.",
      },
      {
        title: "Review and question",
        body: "See strengths, gaps, vague writing and ATS concerns. Ask follow-up questions without losing the report.",
      },
      {
        title: "Compare a role",
        body: "Paste a job description to see matching qualifications, missing requirements and skill gaps.",
      },
      {
        title: "Copy and use",
        body: "Generate a grounded cover letter or career guidance, then copy or download the result.",
      },
    ],
  },

  capabilities: {
    eyebrow: "Capabilities",
    title: "Four tools, one evidence trail",
    description:
      "Every tool is available without registration. Each one uses only the information you supply in this session.",
    items: [
      {
        title: "CV analysis",
        body: "Strengths, weaknesses, missing information, vague descriptions, formatting and ATS concerns, each tied to a CV excerpt.",
        href: "/free",
      },
      {
        title: "Follow-up questions",
        body: "Ask about any finding. Answers use the uploaded CV, the previous analysis and earlier questions as context.",
        href: "/free",
      },
      {
        title: "Job description comparison",
        body: "Match real requirements against evidence in your CV. Absence of evidence is never called absence of skill.",
        href: "/free",
      },
      {
        title: "Cover letter and guidance",
        body: "Generate a letter from your CV and the role, or explore career directions with follow-up conversation.",
        href: "/free",
      },
    ],
  },

  benefits: {
    eyebrow: "Principles",
    title: "Useful first. Honest always.",
    items: [
      {
        title: "Evidence over claims",
        body: "Findings quote the document that produced them. Unsupported claims are filtered out.",
      },
      {
        title: "No invented experience",
        body: "The AI is instructed to use only supplied facts and to say when information is missing.",
      },
      {
        title: "No account required",
        body: "A temporary session gives you access immediately. There is no login, dashboard or checkout.",
      },
      {
        title: "You keep the output",
        body: "Copy full reports, individual sections, letters and guidance, or download them as text.",
      },
    ],
  },

  faq: {
    eyebrow: "Questions",
    title: "Before you begin",
    items: [
      {
        question: "Do I need to register?",
        answer:
          "No. The tools run in a temporary anonymous session. There is no signup, dashboard or saved profile.",
      },
      {
        question: "Will Applaii invent experience I do not have?",
        answer:
          "The AI is instructed to use only your supplied CV and job description, and findings without matching evidence are removed. Career suggestions are framed as possibilities, not guarantees.",
      },
      {
        question: "What happens to my uploaded CV?",
        answer:
          "Files are stored outside the public site, scoped to your temporary session, and deleted automatically with the session. You can clear the session at any time.",
      },
      {
        question: "Can I copy the results?",
        answer:
          "Yes. The full CV analysis, each section, the job comparison, cover letters and guidance all have copy actions. Reports and letters can also be downloaded.",
      },
      {
        question: "Are there paid features?",
        answer:
          "The core AI tools are free to use directly. Bespoke work with the Applaii team is arranged by direct contact; there is no checkout or subscription.",
      },
    ],
  },

  finalCta: {
    eyebrow: "Start with the documents you already have",
    title: "Your next move starts with a clearer picture.",
    description:
      "Upload a CV and get useful, copyable feedback in this session. No registration and no contact needed.",
    cta: "Open the free tools",
    secondary: "Read how it works",
  },

  footer: {
    columns: [
      {
        title: "Product",
        links: [
          { label: "Free tools", href: "/free" },
          { label: "How it works", href: "/#how-it-works" },
          { label: "Capabilities", href: "/features" },
          { label: "Pricing", href: "/pricing" },
        ],
      },
      {
        title: "Company",
        links: [
          { label: "About", href: "/about" },
          { label: "Contact", href: "/contact" },
        ],
      },
      {
        title: "Legal",
        links: [
          { label: "Privacy", href: "/privacy" },
          { label: "Terms", href: "/terms" },
        ],
      },
    ],
  },
} satisfies Record<string, unknown>;
