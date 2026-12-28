"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AustraliaState, PropertyType } from "@/types/market";
import { StateFilterDropdown } from "@/components/filters/StateFilterDropdown";
import { PropertyTypeToggle } from "@/components/filters/PropertyTypeToggle";
import styles from "./profileLayout.module.css";
import { SlidersIcon } from "./ProfileIcons";
import { ThemePreviewSelector } from "./ThemePreviewSelector";
import {
  PreferencesToast,
  type PreferenceToastFeedback,
} from "./PreferencesToast";
import type { ProfilePreferences } from "./types";

interface AppPreferencesCardProps {
  initialPreferences: ProfilePreferences;
  onPreferencesSaved?: (prefs: ProfilePreferences) => void;
  onUnauthorized?: () => void;
}

function toAustraliaState(code: string | null): AustraliaState {
  if (!code) return "All Australia";
  const valid: AustraliaState[] = [
    "NSW",
    "VIC",
    "QLD",
    "WA",
    "SA",
    "TAS",
    "ACT",
    "NT",
  ];
  return valid.includes(code as AustraliaState)
    ? (code as AustraliaState)
    : "All Australia";
}

function applyDocumentTheme(theme: "light" | "dark") {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  if (theme === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Ignore storage errors
  }
}

export const AppPreferencesCard: React.FC<AppPreferencesCardProps> = ({
  initialPreferences,
  onPreferencesSaved,
  onUnauthorized,
}) => {
  const router = useRouter();
  const [savedPrefs, setSavedPrefs] =
    useState<ProfilePreferences>(initialPreferences);
  const [defaultState, setDefaultState] = useState<AustraliaState>(
    toAustraliaState(initialPreferences.defaultState),
  );
  const [defaultPropertyType, setDefaultPropertyType] = useState<PropertyType>(
    initialPreferences.defaultPropertyType,
  );
  const [theme, setTheme] = useState<"light" | "dark">(
    initialPreferences.theme,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<PreferenceToastFeedback | null>(null);
  const [isToastExiting, setIsToastExiting] = useState(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    if (!feedback || isToastExiting) return;
    setIsToastExiting(true);
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    exitTimerRef.current = setTimeout(() => {
      setFeedback(null);
      setIsToastExiting(false);
    }, 200);
  }, [feedback, isToastExiting]);

  const showToast = useCallback((next: PreferenceToastFeedback) => {
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    setIsToastExiting(false);
    setFeedback(next);
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (feedback?.type !== "saved" || isToastExiting) return;
    const timer = setTimeout(() => {
      dismissToast();
    }, 4200);
    return () => clearTimeout(timer);
  }, [feedback, isToastExiting, dismissToast]);

  const savedStateLabel = toAustraliaState(savedPrefs.defaultState);
  const isDirty =
    defaultState !== savedStateLabel ||
    defaultPropertyType !== savedPrefs.defaultPropertyType ||
    theme !== savedPrefs.theme;

  const handleReset = () => {
    setDefaultState(savedStateLabel);
    setDefaultPropertyType(savedPrefs.defaultPropertyType);
    setTheme(savedPrefs.theme);
    dismissToast();
  };

  const handleSave = async () => {
    if (!isDirty || isSaving) return;
    setIsSaving(true);
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    setIsToastExiting(false);
    setFeedback(null);

    try {
      const response = await fetch("/api/auth/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultState: defaultState === "All Australia" ? "" : defaultState,
          defaultPropertyType,
          theme,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        preferences?: ProfilePreferences;
        error?: string;
      } | null;

      if (response.status === 401) {
        onUnauthorized?.();
        return;
      }

      if (!response.ok || !payload?.preferences) {
        showToast({
          type: "error",
          message: payload?.error || "Something went wrong. Please try again.",
        });
        return;
      }

      const nextSaved: ProfilePreferences = {
        defaultState: payload.preferences.defaultState ?? null,
        defaultPropertyType: payload.preferences.defaultPropertyType,
        theme: payload.preferences.theme,
      };
      setSavedPrefs(nextSaved);
      setDefaultState(toAustraliaState(nextSaved.defaultState));
      setDefaultPropertyType(nextSaved.defaultPropertyType);
      setTheme(nextSaved.theme);
      applyDocumentTheme(nextSaved.theme);
      onPreferencesSaved?.(nextSaved);
      router.refresh();
      showToast({
        type: "saved",
        message: "Your defaults have been updated.",
      });
    } catch {
      showToast({
        type: "error",
        message: "Something went wrong. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      className={styles.card}
      aria-labelledby="app-preferences-heading"
      data-node-id="1309:18864"
    >
      <div className={styles.cardHeaderLeft}>
        <div className={styles.iconCircle}>
          <SlidersIcon />
        </div>
        <div>
          <h2 id="app-preferences-heading" className={styles.cardTitle}>
            App preferences
          </h2>
          <p className={styles.cardSubtitle}>
            These defaults apply every time you open PropMark.
          </p>
        </div>
      </div>

      {/* Default state */}
      <div className={styles.sectionBorder}>
        <span className={styles.fieldLabel}>Default state</span>
        <div>
          <StateFilterDropdown
            value={defaultState}
            onChange={(next) => {
              setDefaultState(next);
              dismissToast();
            }}
            propertyType={defaultPropertyType}
          />
        </div>
        <p className={styles.fieldHelper}>
          The state selected when you open Market Explorer.
        </p>
      </div>

      {/* Default property type */}
      <div className={styles.sectionBorder}>
        <span className={styles.fieldLabel}>Default property type</span>
        <div style={{ width: "fit-content" }}>
          <PropertyTypeToggle
            value={defaultPropertyType}
            onChange={(next) => {
              setDefaultPropertyType(next);
              dismissToast();
            }}
          />
        </div>
        <p className={styles.fieldHelper}>Used for prices and rankings.</p>
      </div>

      {/* Theme */}
      <div className={styles.sectionBorder}>
        <span className={styles.fieldLabel}>Theme</span>
        <ThemePreviewSelector
          value={theme}
          onChange={(next) => {
            setTheme(next);
            dismissToast();
          }}
        />
        <p className={styles.fieldHelper}>Choose how PropMark looks.</p>
      </div>

      {/* Footer */}
      <div className={styles.cardFooter}>
        <div>
          {isDirty && (
            <span className={styles.statusUnsaved}>You have unsaved changes</span>
          )}
        </div>

        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={handleReset}
            disabled={!isDirty || isSaving}
          >
            Reset
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => void handleSave()}
            disabled={!isDirty || isSaving}
          >
            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>

      {feedback && (
        <PreferencesToast
          feedback={feedback}
          isExiting={isToastExiting}
          isRetrying={isSaving}
          onRetry={() => void handleSave()}
        />
      )}
    </section>
  );
};
