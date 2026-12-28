"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./profileLayout.module.css";
import overlayStyles from "./profileOverlays.module.css";
import { LockIcon, ServerIcon } from "./ProfileIcons";

export const ProfileAuthRedirectCard: React.FC = () => {
  const router = useRouter();
  const [secondsLeft, setSecondsLeft] = useState(3);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    const timeout = setTimeout(() => {
      router.replace("/login");
    }, 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [router]);

  return (
    <div className={overlayStyles.stateCenterWrap} data-node-id="1319:26353">
      <div className={overlayStyles.stateCard} role="alert">
        <div className={styles.emptyIconCircle} aria-hidden="true">
          <LockIcon />
        </div>
        <h2 className={overlayStyles.stateTitle}>Please sign in to continue</h2>
        <p className={overlayStyles.stateDesc}>
          Your session has expired or you are not signed in.
        </p>
        <Link
          href="/login"
          className={styles.primaryBtn}
          style={{ textDecoration: "none", marginTop: 4 }}
        >
          Go to Sign in
        </Link>
        <p className={overlayStyles.stateNote}>
          Redirecting in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}...
        </p>
      </div>
    </div>
  );
};

interface ProfileLoadErrorCardProps {
  onRetry?: () => void;
}

export const ProfileLoadErrorCard: React.FC<ProfileLoadErrorCardProps> = ({
  onRetry,
}) => {
  const router = useRouter();

  const handleRetry = () => {
    if (onRetry) {
      onRetry();
      return;
    }
    router.refresh();
  };

  return (
    <div className={overlayStyles.stateCenterWrap} data-node-id="1319:26408">
      <div className={overlayStyles.stateCard} role="alert">
        <div className={styles.emptyIconCircle} aria-hidden="true">
          <ServerIcon />
        </div>
        <h2 className={overlayStyles.stateTitle}>We couldn&apos;t load your profile</h2>
        <p className={overlayStyles.stateDesc}>
          Please check your connection and try again.
        </p>
        <button
          type="button"
          className={styles.primaryBtn}
          style={{ marginTop: 4 }}
          onClick={handleRetry}
        >
          Try again
        </button>
      </div>
    </div>
  );
};
