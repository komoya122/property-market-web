import React from "react";
import styles from "./landing.module.css";

export const LandingIntro: React.FC = () => (
  <section className={styles.introSection} data-node-id="995:18182">
    <div className={styles.container}>
      <div className={styles.introRow}>
        <h2 className={styles.introHeadline}>
          Property intelligence,
          <br />
          made simple and precise.
        </h2>
        <p className={styles.introCopy}>
          PropMark turns Australian property data into one clear map. Compare suburbs, track
          year-on-year movement and decide with confidence.
        </p>
      </div>
    </div>
  </section>
);
