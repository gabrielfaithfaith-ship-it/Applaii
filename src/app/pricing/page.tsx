import type { Metadata } from "next";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { Faq } from "@/components/marketing/faq";
import { PricingTable } from "@/components/marketing/pricing-table";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free AI tools and bespoke support from Applaii.",
};

export default function PricingPage() {
  return (
    <>
      <Header />
      <main id="main-content">
        <section className="border-b border-border py-16">
          <Container>
            <h1 className="max-w-2xl text-4xl leading-tight sm:text-5xl">
              Clear access, no countdowns.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
              The core AI tools are available immediately without an account. Bespoke work with our
              team is arranged by direct contact; there is no checkout or subscription.
            </p>
          </Container>
        </section>
        <PricingTable />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
