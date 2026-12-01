import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ButtonLink, Container, SectionHeading } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

export function ProofStrip() {
  const { proof } = siteConfig;
  return (
    <section className="border-b border-primary/15 bg-primary-soft">
      <Container className="grid gap-4 py-5 md:grid-cols-[0.8fr_2fr] md:items-center">
        <p className="mono text-primary">{proof.label}</p>
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          {proof.items.map((item, index) => (
            <li
              key={item}
              className="flex items-center gap-2 border-l-2 border-primary/25 pl-3 text-sm"
            >
              <span className="mono data-num text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              {item}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

export function ProblemSection() {
  const { problem } = siteConfig;
  return (
    <section className="border-b border-border bg-surface py-10 sm:py-12">
      <Container className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
        <SectionHeading
          eyebrow={problem.eyebrow}
          title={problem.title}
          description={problem.description}
        />
        <div className="grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-border bg-border sm:grid-cols-2">
          {problem.points.map((point, index) => (
            <div key={point.title} className="bg-background p-5">
              <p className="mono data-num text-primary">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-4 text-base font-medium">{point.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{point.body}</p>
            </div>
          ))}
          <div className="grid place-items-center bg-primary p-5 sm:col-span-2">
            <p className="max-w-md text-center text-sm font-medium text-white">
              Applaii connects the four steps into one evidence-led workspace.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

export function StepsSection() {
  const { steps } = siteConfig;
  return (
    <section id="how-it-works" className="scroll-mt-24 border-b border-border py-10 sm:py-12">
      <Container>
        <SectionHeading
          eyebrow={steps.eyebrow}
          title={steps.title}
          description={steps.description}
        />
        <ol className="mt-8 grid gap-0 border-t border-border md:grid-cols-3">
          {steps.items.map((step, index) => (
            <li
              key={step.title}
              className="border-b border-border py-5 md:border-b-0 md:border-r md:px-6 md:first:pl-0 md:last:border-r-0 md:last:pr-0"
            >
              <p className="mono data-num text-primary">
                {String(index + 1).padStart(2, "0")} / {String(steps.items.length).padStart(2, "0")}
              </p>
              <span aria-hidden="true" className="mt-4 block h-1 w-8 bg-primary" />
              <h3 className="mt-4 text-lg font-medium">{step.title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

export function CapabilitiesSection() {
  const { capabilities } = siteConfig;
  return (
    <section id="capabilities" className="scroll-mt-24 border-b border-border bg-surface py-10 sm:py-12">
      <Container>
        <SectionHeading
          eyebrow={capabilities.eyebrow}
          title={capabilities.title}
          description={capabilities.description}
        />
        <div className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-border bg-border md:grid-cols-3">
          {capabilities.items.map((item, index) => {
            const featured = index === 0 || index === 3;
            return (
              <Link
                key={item.title}
                href={item.href}
                className={cn(
                  "group flex flex-col justify-between p-5 transition-colors duration-150 ease-[var(--ease-out)]",
                  featured
                    ? "bg-primary text-white hover:bg-primary-strong md:col-span-2"
                    : "bg-background hover:bg-white",
                )}
              >
                <div>
                  <p
                    className={cn(
                      "mono data-num",
                      featured ? "text-white" : "text-primary",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-4 text-xl font-medium">{item.title}</h3>
                  <p
                    className={cn(
                      "mt-2 max-w-lg text-sm leading-relaxed",
                      featured ? "text-white" : "text-muted",
                    )}
                  >
                    {item.body}
                  </p>
                </div>
                <span
                  className={cn(
                    "mt-6 inline-flex items-center gap-1 text-sm",
                    featured ? "text-white" : "text-primary",
                  )}
                >
                  Explore
                  <ArrowUpRight
                    size={15}
                    className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

export function BenefitsSection() {
  const { benefits } = siteConfig;
  return (
    <section className="border-b border-border py-10 sm:py-12">
      <Container className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <SectionHeading eyebrow={benefits.eyebrow} title={benefits.title} />
        <dl className="grid gap-0 border-t border-border sm:grid-cols-2">
          {benefits.items.map((item) => (
            <div
              key={item.title}
              className="border-b border-border py-5 sm:border-l-2 sm:border-l-primary/25 sm:pl-5 sm:odd:border-r sm:odd:border-r-border"
            >
              <dt className="font-medium">{item.title}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-muted">{item.body}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}

export function FinalCta() {
  const { finalCta } = siteConfig;
  return (
    <section className="relative overflow-hidden border-y border-primary bg-primary py-10 text-white sm:py-12">
      <div aria-hidden="true" className="grid-paper-light pointer-events-none absolute inset-0 opacity-60" />
      <Container className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="mono text-white">{finalCta.eyebrow}</p>
          <h2 className="mt-3 max-w-2xl text-[1.75rem] leading-tight sm:text-[2rem]">
            {finalCta.title}
          </h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-white">
            {finalCta.description}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <ButtonLink
            href="/free"
            className="bg-white text-[#171717] hover:bg-white/90"
          >
            {finalCta.cta}
          </ButtonLink>
          <ButtonLink
            href="/#how-it-works"
            variant="secondary"
            className="border-white/30 bg-transparent text-white hover:bg-white/10"
          >
            {finalCta.secondary}
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
