import type { Metadata } from "next";
import { ContactForm } from "@/components/marketing/contact-form";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { Container } from "@/components/ui/primitives";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch about Applaii, reports and implementation help.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  return (
    <>
      <Header />
      <main id="main-content" className="py-16">
        <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <p className="mono text-primary">Contact</p>
            <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">Let&apos;s talk.</h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              {siteConfig.brand.email
                ? "Questions about the free tools, bespoke support, or implementation help? Send a note and we will get back to you."
                : "Questions about the free tools, bespoke support, or implementation help? The free tools are available without an account."}
            </p>
            {siteConfig.brand.email ? (
              <a
                href={`mailto:${siteConfig.brand.email}`}
                className="mt-6 inline-block text-sm font-medium text-primary underline underline-offset-4"
              >
                {siteConfig.brand.email}
              </a>
            ) : null}
          </div>
          <ContactForm defaultTopic={topic} />
        </Container>
      </main>
      <Footer />
    </>
  );
}
