import React from "react";
import { redirect } from "next/navigation";
import styles from "@/components/landing/landing.module.css";
import { getSessionUser } from "@/lib/auth/session";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingIntro } from "@/components/landing/LandingIntro";
import { LandingAdvantagesCards } from "@/components/landing/LandingAdvantagesCards";
import { LandingAboutStats } from "@/components/landing/LandingAboutStats";
import { LandingAdvantagesList } from "@/components/landing/LandingAdvantagesList";
import { LandingCtaBanner } from "@/components/landing/LandingCtaBanner";
import { LandingFooter } from "@/components/landing/LandingFooter";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser().catch(() => null);
  if (user) {
    redirect("/market");
  }

  return (
    <div className={styles.pageRoot} data-node-id="983:18086" data-name="Landing">
      <LandingHero isAuthenticated={false} />
      <LandingIntro />
      <LandingAdvantagesCards />
      <LandingAboutStats />
      <LandingAdvantagesList />
      <LandingCtaBanner />
      <LandingFooter />
    </div>
  );
}
