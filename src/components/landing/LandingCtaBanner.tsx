import React from "react";
import Link from "next/link";
import styles from "./landing.module.css";
import { ArrowRightIcon } from "./LandingHero";

export const LandingCtaBanner: React.FC = () => (
  <section className={styles.ctaSection} data-node-id="996:18226">
    <div className={styles.container}>
      <div className={styles.ctaBanner}>
        <div className={styles.ctaLeft}>
          <h2 className={styles.ctaHeadline}>
            Start exploring the
            <br />
            Australian market.
          </h2>
          <p className={styles.ctaCopy}>
            Search any suburb and see prices, growth and scores in seconds.
          </p>
          <Link href="/login?next=%2Fmarket" className={styles.whitePillBtn}>
            <span>Explore the map</span>
            <span className={styles.btnArrowCircleOrange}>
              <ArrowRightIcon size={14} />
            </span>
          </Link>
        </div>

        <img
          src="/images/landing-pixel-map.svg"
          alt="Australian market pixel map"
          width={360}
          height={342}
          className={styles.ctaPixelMap}
        />
      </div>
    </div>
  </section>
);
