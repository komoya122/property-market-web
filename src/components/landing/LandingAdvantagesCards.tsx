"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./landing.module.css";

const MARKET_BARS = [
  { height: 90, color: "var(--color-primary-300)" },
  { height: 130, color: "var(--color-primary-500)" },
  { height: 70, color: "var(--color-primary-300)" },
  { height: 150, color: "var(--color-primary-600)" },
  { height: 110, color: "var(--color-primary-500)" },
  { height: 180, color: "var(--color-primary-700)" },
  { height: 140, color: "var(--color-primary-800)" },
  { height: 210, color: "var(--color-primary-900)" },
];

const FEATURE_SCORECARDS = [
  { suburb: "Bahrs Scrub", region: "Brisbane, QLD", score: 87 },
  { suburb: "Acacia Ridge", region: "Brisbane, QLD", score: 86 },
  { suburb: "Coopers Plains", region: "Brisbane, QLD", score: 86 },
];

export const LandingAdvantagesCards: React.FC = () => {
  const [activeTabletCard, setActiveTabletCard] = useState<number>(0);
  const [isSliderPaused, setIsSliderPaused] = useState<boolean>(false);
  const cardsGridRef = useRef<HTMLDivElement>(null);
  const activeSlideRef = useRef<number>(0);

  // Auto-slider for the 3 feature cards in mobile viewport (<= 639px)
  useEffect(() => {
    if (typeof window === "undefined" || isSliderPaused) return;
    const mediaQuery = window.matchMedia("(max-width: 639px)");
    if (!mediaQuery.matches) return;

    const timer = window.setInterval(() => {
      const nextIdx = (activeSlideRef.current + 1) % 3;
      activeSlideRef.current = nextIdx;
      const el = cardsGridRef.current;
      if (el && el.scrollWidth > el.clientWidth) {
        const cardWidth = el.scrollWidth / 3;
        el.scrollTo({ left: nextIdx * cardWidth, behavior: "smooth" });
      }
    }, 3500);

    return () => window.clearInterval(timer);
  }, [isSliderPaused]);

  const handleCardsScroll = () => {
    const el = cardsGridRef.current;
    if (!el || el.clientWidth === 0) return;
    const cardWidth = el.scrollWidth / 3;
    const idx = Math.round(el.scrollLeft / cardWidth);
    activeSlideRef.current = Math.max(0, Math.min(2, idx));
  };

  return (
    <section className={styles.cardsSection} data-node-id="995:18192">
      <div className={styles.container}>
        <div
          ref={cardsGridRef}
          className={styles.cardsGrid}
          onScroll={handleCardsScroll}
          onTouchStart={() => setIsSliderPaused(true)}
          onTouchEnd={() => setIsSliderPaused(false)}
          onMouseEnter={() => setIsSliderPaused(true)}
          onMouseLeave={() => setIsSliderPaused(false)}
        >
          {/* Card 1: Interactive Map */}
          <article
            onClick={() => setActiveTabletCard(0)}
            className={`${styles.featureCard} ${styles.cardMap} ${
              activeTabletCard === 0 ? styles.featureCardExpanded : styles.featureCardCollapsed
            }`}
            data-node-id="995:18195"
          >
            <span className={styles.tabletCollapsedLabel}>01</span>
            <p className={styles.cardEyebrow}>01 · Interactive map</p>
            <div className={styles.cardVisual}>
              <img
                src="/images/landing-australia-states.svg"
                alt="Australia States Map"
                width={253}
                height={235}
              />
            </div>
            <div className={styles.cardTextBlock}>
              <h3 className={styles.cardTitle}>Every suburb, one map</h3>
              <p className={styles.cardDesc}>
                Move from state to suburb level and read median prices at a glance.
              </p>
            </div>
          </article>

          {/* Card 2: Market Movement */}
          <article
            onClick={() => setActiveTabletCard(1)}
            className={`${styles.featureCard} ${styles.cardMovement} ${
              activeTabletCard === 1 ? styles.featureCardExpanded : styles.featureCardCollapsed
            }`}
            data-node-id="995:18223"
          >
            <span className={styles.tabletCollapsedLabel}>02</span>
            <p className={styles.cardEyebrow}>02 · Market movement</p>
            <div className={styles.barsVisual} aria-hidden="true">
              {MARKET_BARS.map((bar, idx) => (
                <div
                  key={idx}
                  className={styles.barItem}
                  style={{ height: bar.height, backgroundColor: bar.color }}
                />
              ))}
            </div>
            <div className={styles.cardTextBlock}>
              <h3 className={styles.cardTitle}>Year-on-year, not guesswork</h3>
              <p className={styles.cardDesc}>
                Track price and sales volume against last year before you commit.
              </p>
            </div>
          </article>

          {/* Card 3: Scorecards */}
          <article
            onClick={() => setActiveTabletCard(2)}
            className={`${styles.featureCard} ${styles.cardScorecards} ${
              activeTabletCard === 2 ? styles.featureCardExpanded : styles.featureCardCollapsed
            }`}
            data-node-id="995:18237"
          >
            <span className={styles.tabletCollapsedLabel}>03</span>
            <p className={styles.cardEyebrow}>03 · Suburb scorecards</p>
            <div className={styles.scoreListVisual}>
              {FEATURE_SCORECARDS.map((item) => (
                <div key={item.suburb} className={styles.scoreRow}>
                  <div>
                    <div style={{ fontSize: "var(--font-size-14)", fontWeight: 600 }}>
                      {item.suburb}
                    </div>
                    <div style={{ fontSize: "var(--font-size-12)", opacity: 0.75 }}>
                      {item.region}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: "var(--font-size-24)",
                      fontWeight: "var(--font-weight-medium)",
                    }}
                  >
                    {item.score}
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.cardTextBlock}>
              <h3 className={styles.cardTitle}>Scorecards that compare</h3>
              <p className={styles.cardDesc}>
                Median, growth, yield and IRSAD side by side for any suburb.
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
