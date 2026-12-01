import type { Metadata } from "next";
import { CareerWorkspace } from "@/components/workspace/career-workspace";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Free AI career tools",
  description:
    "Analyse your CV, compare a job description, generate a cover letter and get career guidance without signing up.",
};

export default function FreePage() {
  return (
    <>
      <Header />
      <main id="main-content" className="bg-surface py-8 sm:py-10">
        <Container>
          <div className="max-w-3xl">
            <p className="mono text-primary">Free tools</p>
            <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
              Real AI feedback, no signup.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Upload a CV, ask questions about the analysis, compare a role and copy the results.
              Everything runs in a temporary session on this device.
            </p>
          </div>
          <div className="mt-8">
            <CareerWorkspace />
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
