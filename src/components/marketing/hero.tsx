import {
  BriefcaseBusiness,
  FileText,
  MessageSquareText,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import { Badge, ButtonLink, Container } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

const { hero, steps } = siteConfig;
const stepIcons = [FileText, MessageSquareText, BriefcaseBusiness, PenLine];

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-[#171717] text-white">
      <div
        aria-hidden="true"
        className="grid-paper-light pointer-events-none absolute inset-0 opacity-70"
      />
      <Container className="relative grid gap-8 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:py-14">
        <div className="max-w-2xl">
          <p className="enter mono text-primary-light" style={{ animationDelay: "0ms" }}>
            {hero.eyebrow}
          </p>
          <h1
            className="enter mt-4 text-balance text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.04] font-semibold tracking-[-0.02em]"
            style={{ animationDelay: "100ms" }}
          >
            {hero.title}
          </h1>
          <p
            className="enter mt-5 max-w-xl text-pretty text-base leading-relaxed text-white/70 sm:text-lg"
            style={{ animationDelay: "200ms" }}
          >
            {hero.description}
          </p>
          <div
            className="enter mt-7 flex flex-wrap items-center gap-3"
            style={{ animationDelay: "300ms" }}
          >
            <ButtonLink href="/free">
              {hero.primaryCta}
              <span aria-hidden="true">→</span>
            </ButtonLink>
            <ButtonLink
              href="#how-it-works"
              variant="secondary"
              className="border-white/25 bg-transparent text-white hover:bg-white/10"
            >
              {hero.secondaryCta}
            </ButtonLink>
          </div>
          <p
            className="enter mt-4 text-xs text-white/55"
            style={{ animationDelay: "400ms" }}
          >
            {hero.footnote}
          </p>
        </div>

        <div className="enter" style={{ animationDelay: "500ms" }}>
          <div className="surface overflow-hidden bg-background text-foreground">
            <div className="flex items-center justify-between border-b border-border bg-primary-soft px-5 py-3">
              <span className="mono text-foreground">One session, four tools</span>
              <Badge tone="accent">No account</Badge>
            </div>
            <ol className="grid gap-0">
              {steps.items.slice(0, 4).map((step, index) => {
                const Icon = stepIcons[index];
                return (
                  <li
                    key={step.title}
                    className="flex items-start gap-3 border-b border-border px-5 py-3.5 last:border-b-0"
                  >
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center bg-primary text-primary-foreground">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="mono text-primary">
                        {String(index + 1).padStart(2, "0")}
                      </p>
                      <p className="mt-0.5 text-sm font-medium">{step.title}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="flex items-start gap-2 border-t border-border bg-surface px-5 py-4">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-muted">
                No sample result is shown here. Outputs are generated only from the documents and
                details you provide.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
