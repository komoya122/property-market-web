import React from "react";
import Link from "next/link";
import styles from "./landing.module.css";
import { ArrowRightIcon } from "./LandingHero";

export const LandingAboutStats: React.FC = () => (
  <section id="about" className={styles.aboutSection} data-node-id="995:18258">
    <div className={styles.container}>
      <div className={styles.aboutRow}>
        <div>
          <span className={styles.aboutTag}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "var(--radius-full)",
                backgroundColor: "var(--color-primary-900)",
              }}
              aria-hidden="true"
            />
            About PropMark
          </span>
        </div>

        <div className={styles.aboutRight}>
          <h2 className={styles.aboutStatement}>
            Guiding every property decision with precision, insight and market expertise.
          </h2>
          <p className={styles.aboutCopy}>
            PropMark brings suburb-level pricing, growth and demographic signals into a single,
            readable view, so buyers, investors and agents can compare markets without wading
            through spreadsheets.
          </p>
          <Link href="/login?next=%2Fmarket" className={styles.darkPillBtn}>
            <span>Learn more about us</span>
            <span className={styles.btnArrowCircleLight}>
              <ArrowRightIcon size={14} />
            </span>
          </Link>
        </div>
      </div>

      <div className={styles.statsGrid} data-node-id="995:18274">
        <div className={styles.statItem}>
          <p className={styles.statValue}>1,300+</p>
          <p className={styles.statLabel}>Suburbs covered</p>
        </div>
        <div className={styles.statItem}>
          <p className={styles.statValue}>8</p>
          <p className={styles.statLabel}>States &amp; territories</p>
        </div>
        <div className={styles.statItem}>
          <p className={styles.statValue}>2</p>
          <p className={styles.statLabel}>Property types</p>
        </div>
        <div className={styles.statItem}>
          <p className={styles.statValue}>2026</p>
          <p className={styles.statLabel}>Latest data year</p>
        </div>
      </div>
    </div>
  </section>
);
