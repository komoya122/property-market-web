"use client";

import React, { useState } from "react";
import styles from "./profileLayout.module.css";
import overlayStyles from "./profileOverlays.module.css";
import { LockIcon, LogOutIcon } from "./ProfileIcons";

export const SecuritySessionCard: React.FC = () => {
  const [showPasswordInfo, setShowPasswordInfo] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleConfirmSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Redirect even if network call fails
    } finally {
      window.location.assign("/");
    }
  };

  return (
    <>
      <section
        className={styles.card}
        aria-labelledby="security-session-heading"
        data-node-id="1309:19326"
      >
        <div className={styles.cardHeaderLeft}>
          <div className={styles.iconCircle}>
            <LockIcon />
          </div>
          <h2 id="security-session-heading" className={styles.cardTitle}>
            Security &amp; session
          </h2>
        </div>

        <div className={styles.securityRow}>
          <div>
            <div className={styles.securityRowTitle}>Password</div>
            <div className={styles.securityRowSub}>Change your password</div>
          </div>
          <button
            type="button"
            className={styles.subtleBtn}
            onClick={() => setShowPasswordInfo((prev) => !prev)}
          >
            Change password
          </button>
        </div>

        {showPasswordInfo && (
          <div className={styles.infoBanner} role="status">
            Password changes are managed by your workspace administrator.
          </div>
        )}

        <div className={styles.securityRow}>
          <div>
            <div className={styles.securityRowTitle}>Current session</div>
            <div className={styles.securityRowSub}>
              <span className={styles.statusDot} aria-hidden="true" />
              Signed in on this device. Your session stays active for 7 days.
            </div>
          </div>
        </div>

        <div className={styles.securityRow}>
          <div>
            <div className={styles.securityRowTitle}>Sign out</div>
            <div className={styles.securityRowSub}>
              Sign out of PropMark on this device.
            </div>
          </div>
          <button
            type="button"
            className={styles.dangerOutlineBtn}
            onClick={() => setShowSignOutModal(true)}
            aria-label="Sign out"
          >
            <LogOutIcon />
            Sign out
          </button>
        </div>
      </section>

      {showSignOutModal && (
        <div
          className={overlayStyles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-modal-title"
          data-node-id="1319:26304"
        >
          <div className={overlayStyles.modalCard}>
            <div className={overlayStyles.modalDangerIcon} aria-hidden="true">
              <LogOutIcon />
            </div>
            <h3 id="signout-modal-title" className={overlayStyles.modalTitle}>
              Sign out of PropMark?
            </h3>
            <p className={overlayStyles.modalBody}>
              You will need to sign in again to access your preferences and watchlist.
            </p>
            <div className={overlayStyles.modalActions}>
              <button
                type="button"
                className={overlayStyles.modalCancelBtn}
                onClick={() => setShowSignOutModal(false)}
                disabled={isSigningOut}
              >
                Cancel
              </button>
              <button
                type="button"
                className={overlayStyles.modalDangerBtn}
                onClick={() => void handleConfirmSignOut()}
                disabled={isSigningOut}
              >
                {isSigningOut ? (
                  <>
                    <span className={overlayStyles.btnSpinner} aria-hidden="true" />
                    Signing out...
                  </>
                ) : (
                  "Sign out"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
