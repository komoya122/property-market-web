import React from "react";
import styles from "@/components/landing/landing.module.css";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingIntro } from "@/components/landing/LandingIntro";
import { LandingAdvantagesCards } from "@/components/landing/LandingAdvantagesCards";
import { LandingAboutStats } from "@/components/landing/LandingAboutStats";
import { LandingAdvantagesList } from "@/components/landing/LandingAdvantagesList";
import { LandingCtaBanner } from "@/components/landing/LandingCtaBanner";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default function HomePage() {
  return (
    <div className={styles.pageRoot} data-node-id="983:18086" data-name="Landing">
      <LandingHero />
      <LandingIntro />
      <LandingAdvantagesCards />
      <LandingAboutStats />
      <LandingAdvantagesList />
      <LandingCtaBanner />
      <LandingFooter />
    </div>
  );
}
