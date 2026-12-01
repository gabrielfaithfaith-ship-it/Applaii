import type { Metadata } from "next";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms of use for the Applaii web application.",
};

const sections = [
  {
    title: "Nature of the service",
    body: "Applaii provides AI-assisted analysis of material you supply. It does not provide employment guarantees, professional accreditation, legal advice or automatic job placement.",
  },
  {
    title: "Your information",
    body: "You are responsible for the accuracy of the CVs, job descriptions and background information you provide, and for having permission to share them.",
  },
  {
    title: "AI-generated output",
    body: "Analysis is generated from information you supply and may be incomplete or incorrect. Findings are filtered against quoted evidence, but you should verify important details. Career suggestions are possibilities to explore, not decisions about your suitability for a role.",
  },
  {
    title: "Acceptable use",
    body: "Do not upload documents you are not authorised to share, attempt to access another session, or use the service to make automated decisions about other people.",
  },
  {
    title: "Pricing and availability",
    body: "Core tools are free to use in a temporary session with per-session limits. Bespoke work with the team is arranged by direct contact. There is no checkout or subscription.",
  },
  {
    title: "Draft notice",
    body: "These terms are a product-level disclosure and should be reviewed by qualified counsel before commercial launch.",
  },
];

export default function TermsPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="py-16">
        <Container className="max-w-4xl">
          <p className="mono text-primary">Terms</p>
          <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">Terms of use.</h1>
          <p className="mt-4 text-sm text-muted">Last updated: 29 November 2026</p>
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
