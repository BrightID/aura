import Hero from "./Hero";
import WhyAura from "./WhyAura";
import HowItWorks from "./HowItWorks";
import UseCases from "./UseCases";
import FAQ from "./FAQ";
import CTA from "./CTA";
import { useReveal, useSection } from "../interact";

export default function Home() {
  useReveal(() => document.getElementById("main-content"));
  useSection("why");
  useSection("use-cases");
  useSection("how-it-works");
  useSection("faq");
  return (
    <main id="main-content">
      <Hero />
      <WhyAura />
      <UseCases />
      <HowItWorks />
      <FAQ />
      <CTA />
    </main>
  );
}
