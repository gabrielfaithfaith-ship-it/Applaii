import type { Metadata } from "next";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { FinalCta } from "@/components/marketing/sections";
import { Container } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Why Applaii exists and how it makes career decisions clearer.",
};

const principles = [
  {
    title: "Evidence over unsupported claims",
    body: "Every finding should be traceable to a document the user supplied and can check.",
  },
  {
    title: "Possibilities, not verdicts",
    body: "Career tools should widen a person's view of what is plausible, not close doors on their behalf.",
  },
  {
    title: "Useful before paid",
    body: "The free plan should answer a real question, not merely advertise the paid one.",
  },
  {
    title: "Honest about limits",
    body: "Missing data is reported as missing. Billing, job data and AI processing are described as they are.",
  },
];

export default function AboutPage() {
  return (
    <>
      <Header />
      <main id="main-content">
        <section className="border-b border-border py-16">
          <Container className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="mono text-primary">About</p>
              <h1 className="mt-4 max-w-2xl text-4xl leading-tight sm:text-5xl">
                {siteConfig.brand.positioning}
              </h1>
            </div>
            <p className="max-w-xl text-base leading-relaxed text-muted lg:self-end">
              {siteConfig.brand.description} Applaii is built for students, job seekers, working
              professionals and career changers who need a clearer link between what they have done
              and what they could do next.
            </p>
          </Container>
        </section>
        <section className="py-16">
          <Container>
            <h2 className="text-2xl">How we think about career tools</h2>
            <dl className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-border bg-border sm:grid-cols-2">
              {principles.map((principle) => (
                <div key={principle.title} className="bg-background p-7">
                  <dt className="font-medium">{principle.title}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-muted">{principle.body}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
