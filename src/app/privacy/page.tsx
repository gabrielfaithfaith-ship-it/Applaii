import type { Metadata } from "next";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { Container } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Applaii handles temporary sessions, CV uploads and AI processing.",
};

const sections = [
  {
    title: "Temporary sessions",
    body: "Applaii does not require an account. A random session token is kept in an HttpOnly cookie; only a hash of it is stored on the server. Session data expires after six hours.",
  },
  {
    title: "Documents",
    body: "Uploaded PDF and DOCX files are validated and converted to text in memory. The original file is not retained. Extracted text is kept only in the temporary session store, linked to the session, and deleted when that session expires or is cleared. Files are never served directly.",
  },
  {
    title: "AI processing",
    body: "Extracted text and the information you enter are sent from the server to a configured AI provider to produce the requested analysis. API keys are never exposed in the browser. Full document contents are not written to application logs.",
  },
  {
    title: "AI provider data use",
    body: "The AI provider is chosen by whoever deploys this site. Free tiers can have different data policies: Google states that content sent to its free Gemini tier may be used to improve its products, while its paid tier is not. If your document contains sensitive information, confirm which provider and tier this deployment uses before uploading.",
  },
  {
    title: "Results",
    body: "Analyses and conversation turns are kept only for the temporary session so that follow-up questions can use earlier context. They are not attached to an identity and are deleted with the session.",
  },
  {
    title: "Payments",
    body: "There is no checkout, subscription or saved payment state. Bespoke work with the team is arranged by direct contact.",
  },
  {
    title: "Your controls",
    body: "Use “Start a fresh session” in the tool workspace to delete your session data immediately. Closing the tab and waiting six hours also removes it automatically.",
  },
  {
    title: "Contact",
    body: `For privacy questions, email ${siteConfig.brand.email}. This page is a product disclosure, not a substitute for legal review before launch.`,
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="py-16">
        <Container className="max-w-4xl">
          <p className="mono text-primary">Privacy</p>
          <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">Your information, accounted for.</h1>
          <p className="mt-4 text-sm text-muted">Last updated: 1 December 2026</p>
          <div className="mt-12 border-t border-border">
            {sections.map((section, index) => (
              <section key={section.title} className="grid gap-3 border-b border-border py-6 sm:grid-cols-[80px_1fr]">
                <p className="mono data-num text-muted">{String(index + 1).padStart(2, "0")}</p>
                <div>
                  <h2 className="text-base font-medium">{section.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{section.body}</p>
                </div>
              </section>
            ))}
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
