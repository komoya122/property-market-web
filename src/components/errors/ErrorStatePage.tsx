"use client";

import React from "react";
import Link from "next/link";
import styles from "./errorState.module.css";

interface ErrorStatePageProps {
  code: "404" | "500";
  title: string;
  description: string;
  onRetry?: () => void;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

export const ErrorStatePage: React.FC<ErrorStatePageProps> = ({
  code,
  title,
  description,
  onRetry,
  primaryHref = "/",
  primaryLabel = "Back to Home",
  secondaryHref,
  secondaryLabel,
}) => {
  const isServerError = code === "500";

  return (
    <main className={styles.wrapper}>
      <section className={styles.card} role={isServerError ? "alert" : "status"}>
        <div
          className={`${styles.iconCircle} ${
            isServerError ? styles.iconDanger : styles.iconPrimary
          }`}
          aria-hidden="true"
        >
          {isServerError ? (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M12 7.5V12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              <circle cx="12" cy="16" r="1" fill="currentColor" />
            </svg>
          ) : (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          )}
        </div>

        <span
          className={`${styles.codeBadge} ${
            isServerError ? styles.badgeDanger : styles.badgePrimary
          }`}
        >
          Error {code}
        </span>

        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>

        <div className={styles.actions}>
          {onRetry ? (
            <button type="button" className={styles.primaryBtn} onClick={onRetry}>
              Try again
            </button>
          ) : (
            <Link href={primaryHref} className={styles.primaryBtn}>
              {primaryLabel}
            </Link>
          )}

          {secondaryHref && secondaryLabel && (
            <Link href={secondaryHref} className={styles.secondaryBtn}>
              {secondaryLabel}
            </Link>
          )}
        </div>
      </section>
    </main>
  );
};
