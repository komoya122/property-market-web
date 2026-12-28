"use client";

import React from "react";
import overlayStyles from "./profileOverlays.module.css";
import { CircleAlertIcon, CircleCheckIcon } from "./ProfileIcons";

export interface PreferenceToastFeedback {
  type: "saved" | "error";
  message: string;
}

interface PreferencesToastProps {
  feedback: PreferenceToastFeedback;
  isExiting: boolean;
  isRetrying: boolean;
  onRetry: () => void;
}

export const PreferencesToast: React.FC<PreferencesToastProps> = ({
  feedback,
  isExiting,
  isRetrying,
  onRetry,
}) => {
  const isSaved = feedback.type === "saved";

  return (
    <div className={overlayStyles.toastContainer}>
      <div
        className={`${overlayStyles.toastCard} ${
          isSaved ? overlayStyles.toastSuccess : overlayStyles.toastError
        } ${isExiting ? overlayStyles.toastExiting : overlayStyles.toastEntering}`}
        role={isSaved ? "status" : "alert"}
        aria-live="polite"
        data-node-id={isSaved ? "1319:26503" : "1319:26504"}
      >
        <span
          className={
            isSaved
              ? overlayStyles.toastIconSuccess
              : overlayStyles.toastIconError
          }
        >
          {isSaved ? <CircleCheckIcon /> : <CircleAlertIcon />}
        </span>
        <div className={overlayStyles.toastBody}>
          <p className={overlayStyles.toastTitle}>
            {isSaved ? "Preferences saved" : "Couldn't save preferences"}
          </p>
          <p className={overlayStyles.toastMessage}>{feedback.message}</p>
          {!isSaved && (
            <button
              type="button"
              className={overlayStyles.toastRetryBtn}
              onClick={onRetry}
              disabled={isRetrying}
            >
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
