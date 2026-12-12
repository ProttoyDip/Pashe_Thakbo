import type { Metadata } from "next";
import { metaFor } from "@/lib/pageMeta";
import { Reveal } from "@/components/animations/Reveal";
import { AbuseTypes } from "@/components/home/AbuseTypes";
import { BeliefSection } from "@/components/home/BeliefSection";
import { BondhuShowcase } from "@/components/home/BondhuShowcase";
import { FamilySection } from "@/components/home/FamilySection";
import { FeatureCards } from "@/components/home/FeatureCards";
import { PrivacyShowcase } from "@/components/home/PrivacyShowcase";
import { Hero } from "@/components/home/Hero";
import { SceneGallery } from "@/components/home/SceneGallery";
import { StepsSection } from "@/components/home/StepsSection";
import { SupportCircle } from "@/components/home/SupportCircle";
import { AffirmationBand, ClosingCta } from "@/components/home/StorySections";

export const metadata: Metadata = metaFor("/");

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeatureCards />
      <div className="mx-auto grid max-w-384 gap-5 px-4 pt-5 sm:px-6 lg:gap-6 lg:px-10 lg:pt-7 xl:grid-cols-[1.12fr_1fr] xl:px-18">
        <Reveal className="h-full">
          <StepsSection className="h-full" />
        </Reveal>
        <Reveal delay={0.1} className="h-full">
          <FamilySection className="h-full" />
        </Reveal>
      </div>
      <AffirmationBand set="one" />
      <BeliefSection />
      <SceneGallery />
      <AbuseTypes />
      <BondhuShowcase />
      <PrivacyShowcase />
      <SupportCircle />
      <AffirmationBand set="two" reverse tone="dark" />
      <ClosingCta />
    </>
  );
}
