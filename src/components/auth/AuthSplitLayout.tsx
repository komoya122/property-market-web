"use client";

import React from "react";
import Link from "next/link";
import styles from "./authLayout.module.css";
import { QuoteMarkIcon } from "./AuthIcons";

interface AuthSplitLayoutProps {
  nodeId: string;
  dataName: string;
  children: React.ReactNode;
}

export const AuthSplitLayout: React.FC<AuthSplitLayoutProps> = ({
  nodeId,
  dataName,
  children,
}) => (
  <div className={styles.pageShell} data-node-id={nodeId} data-name={dataName}>
    {/* Left Column: Logo + Form + Legal Footer */}
    <div className={styles.leftColumn}>
      <Link href="/" className={styles.brandLogo} aria-label="PropMark Home">
        <span>Prop</span>
        <span className={styles.brandAccent}>Mark</span>
      </Link>

      <main className={styles.formCenterWrap}>{children}</main>

      <footer className={styles.footerLegal}>
        <p>
          {dataName === "Register"
            ? "By creating an account, you agree to our Terms of Service and Privacy Policy."
            : "By signing in, you agree to our Terms of Service and Privacy Policy."}
        </p>
        <p>© 2026 PropMark. All rights reserved.</p>
      </footer>
    </div>

    {/* Right Column: Sunset Visual Hero Card */}
    <aside className={styles.rightHeroCard} aria-label="PropMark highlight">
      <img
        src="/images/auth-hero-bg.png"
        alt="Australian residential suburb overlooking Sydney harbour at sunset"
        className={styles.rightHeroImg}
      />
      <div className={styles.rightHeroContent}>
        <div className={styles.quoteBadge} aria-hidden="true">
          <QuoteMarkIcon size={22} />
        </div>
        <div className={styles.heroCopy}>
          <h2 className={styles.heroHeading}>Know any Australian suburb in seconds.</h2>
          <p className={styles.heroSubheading}>
            Median prices, sales trends and price forecasts in one place.
          </p>
        </div>
      </div>
    </aside>
  </div>
);
