import type { Metadata } from "next";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { CapabilitiesSection, FinalCta, StepsSection } from "@/components/marketing/sections";
import { Container, SectionHeading } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Capabilities",
  description: "The four free AI tools in the Applaii workspace.",
};

const notes = [
  {
    id: "cv-analysis",
    title: "CV analysis",
    body: "A PDF or DOCX upload is parsed on the server and analysed by the AI provider. Findings cite excerpts from the extracted text; unsupported claims are removed before you see them.",
  },
  {
    id: "follow-ups",
    title: "Follow-up questions",
    body: "Ask about any finding. The answer uses the uploaded CV, the earlier analysis and previous questions in the same temporary session. The report stays visible.",
  },
  {
    id: "job-analysis",
    title: "Job description comparison",
    body: "A pasted job description is compared with evidence in your CV. Matching qualifications, missing requirements and skill gaps are explained separately.",
  },
  {
    id: "outputs",
    title: "Cover letter and guidance",
    body: "Generate a grounded cover letter from your CV and the role, or explore career directions with follow-up conversation. Every result has a copy action.",
  },
];

export default function FeaturesPage() {
  return (
    <>
      <Header />
      <main id="main-content">
        <section className="border-b border-border py-16">
          <Container>
            <SectionHeading
              eyebrow="Capabilities"
              title="Four tools, one evidence trail"
              description="Each capability works without an account and is designed to feed the next one."
            />
          </Container>
        </section>
        <section className="border-b border-border">
          <Container className="grid gap-px bg-border py-0 md:grid-cols-2">
            {notes.map((note) => (
              <div key={note.id} id={note.id} className="scroll-mt-24 bg-background p-8">
                <h2 className="text-lg font-medium">{note.title}</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">{note.body}</p>
              </div>
            ))}
          </Container>
        </section>
        <CapabilitiesSection />
        <StepsSection />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
