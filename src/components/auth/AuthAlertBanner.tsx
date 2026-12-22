"use client";

import React from "react";
import Link from "next/link";
import styles from "./authLayout.module.css";
import {
  AlertCircleIcon,
  BanIcon,
  ClockIcon,
  ServerErrorIcon,
} from "./AuthIcons";

export type AuthErrorBannerState =
  | { kind: "invalid_credentials" }
  | { kind: "account_disabled" }
  | { kind: "rate_limit"; secondsLeft: number }
  | { kind: "server_error" }
  | { kind: "conflict" };

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

interface AuthAlertBannerProps {
  banner: AuthErrorBannerState | null;
  onRetry?: () => void;
}

export const AuthAlertBanner: React.FC<AuthAlertBannerProps> = ({ banner, onRetry }) => {
  if (!banner) return null;

  if (banner.kind === "invalid_credentials") {
    return (
      <div className={`${styles.alertBox} ${styles.alertDanger}`} role="alert">
        <span style={{ flexShrink: 0, marginTop: 1 }}>
          <AlertCircleIcon size={16} />
        </span>
        <div>Incorrect email, username or password. Please try again.</div>
      </div>
    );
  }

  if (banner.kind === "account_disabled") {
    return (
      <div className={`${styles.alertBox} ${styles.alertDanger}`} role="alert">
        <span style={{ flexShrink: 0, marginTop: 1 }}>
          <BanIcon size={16} />
        </span>
        <div>
          <div style={{ fontWeight: "var(--font-weight-semibold)" }}>
            This account has been disabled.
          </div>
          <div>
            Contact support if you think this is a mistake.{" "}
            <Link href="/#footer" className={styles.inlineLink}>
              Contact support
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (banner.kind === "rate_limit") {
    return (
      <div className={`${styles.alertBox} ${styles.alertWarning}`} role="alert">
        <span style={{ flexShrink: 0, marginTop: 1, color: "var(--color-warning-900)" }}>
          <ClockIcon size={16} />
        </span>
        <div>
          <div>Too many attempts. Please wait a moment before trying again.</div>
          <div className={styles.countdownPill}>
            Try again in {formatCountdown(banner.secondsLeft)}
          </div>
        </div>
      </div>
    );
  }

  if (banner.kind === "conflict") {
    return (
      <div className={`${styles.alertBox} ${styles.alertDanger}`} role="alert">
        <span style={{ flexShrink: 0, marginTop: 1 }}>
          <AlertCircleIcon size={16} />
        </span>
        <div>
          This email or username is already registered.{" "}
          <Link href="/login" className={styles.inlineLink}>
            Sign in instead
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.alertBox} ${styles.alertDanger}`} role="alert">
      <span style={{ flexShrink: 0, marginTop: 1 }}>
        <ServerErrorIcon size={16} />
      </span>
      <div>
        <div>Something went wrong on our side. Please try again.</div>
        {onRetry && (
          <button type="button" className={styles.alertActionBtn} onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    </div>
  );
};
