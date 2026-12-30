import React from "react";
import Link from "next/link";
import styles from "./landing.module.css";
import { ArrowRightIcon } from "./LandingHero";

const ADVANTAGE_ROWS = [
  {
    num: "01",
    title: "Suburb-level pricing",
    desc: "Median house and unit prices for every suburb, not just city averages.",
    href: "/market",
  },
  {
    num: "02",
    title: "Year-on-year trends",
    desc: "See how each suburb has moved against the previous year, with sales volume alongside.",
    href: "/market",
  },
  {
    num: "03",
    title: "Houses and Units",
    desc: "Switch property type in one click; each market keeps its own benchmarks and rankings.",
    href: "/market?type=units",
  },
  {
    num: "04",
    title: "Honest data coverage",
    desc: 'Suburbs without enough sales are marked "No published data" instead of being guessed.',
    href: "/market",
  },
  {
    num: "05",
    title: "Built for Australia",
    desc: "State, region and suburb hierarchy designed around Australian geography and IRSAD scores.",
    href: "/market",
  },
];

export const LandingAdvantagesList: React.FC = () => (
  <section className={styles.listSection} data-node-id="996:18181">
    <div className={styles.container}>
      <div className={styles.listHeader}>
        <h2 className={styles.listHeadline}>
          Everything you need to
          <br />
          read the market.
        </h2>
        <p className={styles.listSubcopy}>
          Built around how Australian property is actually bought, sold and compared.
        </p>
      </div>

      <div>
        {ADVANTAGE_ROWS.map((row) => (
          <Link
            key={row.num}
            href={`/login?next=${encodeURIComponent(row.href)}`}
            className={styles.listRow}
          >
            <span className={styles.listNum}>{row.num}</span>
            <h3 className={styles.listTitle}>{row.title}</h3>
            <p className={styles.listDesc}>{row.desc}</p>
            <span className={styles.listRowArrow} aria-hidden="true">
              <ArrowRightIcon size={14} />
            </span>
          </Link>
        ))}
      </div>
    </div>
  </section>
);
