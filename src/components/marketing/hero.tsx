import { Quote } from "lucide-react";
import { Badge, ButtonLink, Container } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

const { hero } = siteConfig;

const passes = ["CV analysis", "Follow-up", "Job match", "Letter + guidance"];

const reportRows = [
  { label: "Strengths", kind: "Quoted" },
  { label: "Weaknesses", kind: "Quoted" },
  { label: "Missing information", kind: "Advice" },
  { label: "Vague descriptions", kind: "Quoted" },
  { label: "ATS concerns", kind: "Quoted" },
  { label: "Recommendations", kind: "Advice" },
];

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
              <span className="mono text-foreground">CV analysis</span>
              <Badge tone="accent">Grounded</Badge>
            </div>

            <div className="grid sm:grid-cols-[8.5rem_minmax(0,1fr)]">
              <div className="hidden bg-[#171717] p-4 sm:block">
                <p className="mono text-white/55">Session</p>
                <ol className="mt-3 grid gap-2.5">
                  {passes.map((pass, index) => (
                    <li key={pass} className="flex items-baseline gap-2 text-sm">
                      <span
                        className={cn(
                          "mono",
                          index === 0 ? "text-primary-light" : "text-white/50",
                        )}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className={index === 0 ? "text-white" : "text-white/55"}>
                        {pass}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="p-4 sm:p-5">
                <p className="mono text-muted">Report sections</p>
                <ul className="mt-3">
                  {reportRows.map((row) => (
                    <li
                      key={row.label}
                      className="flex items-center justify-between gap-3 border-t border-border py-2.5"
                    >
                      <span className="text-[0.8125rem] text-foreground/85">{row.label}</span>
                      <span
                        className={cn(
                          "mono",
                          row.kind === "Quoted" ? "text-primary" : "text-muted",
                        )}
                      >
                        {row.kind}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Quote size={13} className="text-primary" aria-hidden="true" />
                    Each quote keeps its source line
                  </span>
                  <span className="mono text-[0.6875rem] text-muted">Copy and download</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
