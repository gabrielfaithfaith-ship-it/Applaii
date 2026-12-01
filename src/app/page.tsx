import { Faq } from "@/components/marketing/faq";
import { Header } from "@/components/marketing/header";
import { Footer } from "@/components/marketing/footer";
import { Hero } from "@/components/marketing/hero";
import { PricingTable } from "@/components/marketing/pricing-table";
import {
  BenefitsSection,
  CapabilitiesSection,
  FinalCta,
  ProblemSection,
  ProofStrip,
  StepsSection,
} from "@/components/marketing/sections";

export default function HomePage() {
  return (
    <>
      <Header />
      <main id="main-content">
        <Hero />
        <ProofStrip />
        <ProblemSection />
        <StepsSection />
        <CapabilitiesSection />
        <BenefitsSection />
        <PricingTable />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
