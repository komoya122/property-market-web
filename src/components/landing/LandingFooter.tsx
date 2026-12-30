import React from "react";
import Link from "next/link";
import styles from "./landing.module.css";

export const LandingFooter: React.FC = () => (
  <footer id="footer" className={styles.footer} data-node-id="996:18238">
    <div className={styles.container}>
      <div className={styles.footerTop}>
        <div className={styles.footerBrand}>
          <Link href="/" className={styles.logo}>
            Prop<span className={styles.logoAccent}>Mark</span>
          </Link>
          <p
            style={{
              margin: 0,
              fontSize: "var(--font-size-14)",
              color: "var(--color-neutral-600)",
              lineHeight: "var(--line-height-20)",
            }}
          >
            Australian property market intelligence, one clear map.
          </p>
        </div>

        <div className={styles.footerLinksWrap}>
          <div className={styles.footerCol}>
            <p className={styles.footerColTitle}>Product</p>
            <Link href="/login?next=%2Fmarket%3Ftype%3Dhouses" className={styles.footerLink}>
              Houses
            </Link>
            <Link href="/login?next=%2Fmarket%3Ftype%3Dunits" className={styles.footerLink}>
              Units
            </Link>
            <Link href="/login?next=%2Fmarket" className={styles.footerLink}>
              Suburb profile
            </Link>
            <a href="#about" className={styles.footerLink}>
              Methodology
            </a>
          </div>

          <div className={styles.footerCol}>
            <p className={styles.footerColTitle}>Company</p>
            <a href="#about" className={styles.footerLink}>
              About
            </a>
            <a href="#footer" className={styles.footerLink}>
              Contact
            </a>
            <a href="#footer" className={styles.footerLink}>
              Careers
            </a>
          </div>

          <div className={styles.footerCol}>
            <p className={styles.footerColTitle}>Legal</p>
            <a href="#footer" className={styles.footerLink}>
              Privacy
            </a>
            <a href="#footer" className={styles.footerLink}>
              Terms
            </a>
            <a href="#footer" className={styles.footerLink}>
              Data sources
            </a>
          </div>
        </div>
      </div>

      <div className={styles.footerBottom}>
        <p style={{ margin: 0 }}>© 2026 PropMark. All rights reserved.</p>
        <p style={{ margin: 0 }}>Data is indicative only and is not financial advice.</p>
      </div>
    </div>
  </footer>
);
