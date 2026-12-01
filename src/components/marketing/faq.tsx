import { Plus } from "lucide-react";
import { Container, SectionHeading } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

export function Faq() {
  const { faq } = siteConfig;
  return (
    <section id="faq" className="scroll-mt-24 py-10 sm:py-12">
      <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <SectionHeading eyebrow={faq.eyebrow} title={faq.title} />
        <div className="border-t border-border">
          {faq.items.map((item) => (
            <details key={item.question} className="group border-b border-border">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 text-base font-medium transition-colors duration-150 ease-[var(--ease-out)] hover:bg-primary-soft/60 marker:hidden">
                {item.question}
                <Plus
                  size={18}
                  className="shrink-0 text-muted transition-transform duration-150 ease-[var(--ease-out)] group-open:rotate-45"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-2xl pb-4 text-sm leading-relaxed text-muted">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
