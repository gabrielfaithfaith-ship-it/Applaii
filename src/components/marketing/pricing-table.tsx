import Link from "next/link";
import { Check } from "lucide-react";
import { Container, SectionHeading } from "@/components/ui/primitives";
import { pricingPlans } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export function PricingTable() {
  return (
    <section id="pricing" className="scroll-mt-24 border-y border-primary/15 bg-primary-soft py-10 sm:py-12">
      <Container>
        <SectionHeading
          eyebrow="Access"
          title="Use the tools first. Talk to us only if you need more."
          description="The core AI tools are free and open. Bespoke work with the team is arranged through direct contact; there is no checkout or subscription."
        />
        <div className="mt-6 grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-border bg-border md:grid-cols-2">
          {pricingPlans.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                "flex flex-col p-6",
                plan.featured ? "bg-primary text-white" : "bg-background",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-medium">{plan.name}</h3>
                {plan.featured ? <span className="mono text-white">Free to use</span> : null}
              </div>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="data-num text-3xl font-semibold">{plan.price}</span>
                {plan.period ? (
                  <span className={cn("text-sm", plan.featured ? "text-white" : "text-muted")}>
                    {plan.period}
                  </span>
                ) : null}
              </p>
              <p
                className={cn(
                  "mt-2 text-sm leading-relaxed",
                  plan.featured ? "text-white" : "text-muted",
                )}
              >
                {plan.description}
              </p>
              <ul
                className={cn(
                  "mt-5 grid gap-2.5 border-t pt-5",
                  plan.featured ? "border-white/25" : "border-border",
                )}
              >
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <Check
                      size={16}
                      className={cn("mt-0.5 shrink-0", plan.featured ? "text-white" : "text-success")}
                      aria-hidden="true"
                    />
                    {feature}
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-2">
                <Link
                  href={plan.href}
                  className={cn(
                    "inline-flex w-full items-center justify-center rounded-[var(--radius-sm)] px-4 py-2.5 text-sm font-medium transition-colors duration-150 ease-[var(--ease-out)]",
                    plan.featured
                      ? "bg-white text-[#171717] hover:bg-white/90"
                      : "border border-border hover:bg-surface",
                  )}
                >
                  {plan.cta}
                </Link>
                <p className={cn("mt-3 text-xs", plan.featured ? "text-white" : "text-muted")}>
                  {plan.note}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
