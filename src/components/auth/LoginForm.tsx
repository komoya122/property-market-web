"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./authLayout.module.css";
import { AuthAlertBanner, type AuthErrorBannerState } from "./AuthAlertBanner";
import { EyeIcon, LockIcon, UserIcon } from "./AuthIcons";
import { AuthSplitLayout } from "./AuthSplitLayout";

interface LoginFieldErrors {
  identifier?: string;
  password?: string;
}

export const LoginForm: React.FC = () => {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [banner, setBanner] = useState<AuthErrorBannerState | null>(null);

  const isRateLimited = banner?.kind === "rate_limit" && banner.secondsLeft > 0;
  const isDisabledAccount = banner?.kind === "account_disabled";
  const isSubmitBlocked = isSubmitting || isRateLimited || isDisabledAccount;

  useEffect(() => {
    if (banner?.kind !== "rate_limit" || banner.secondsLeft <= 0) return;
    const timer = setTimeout(() => {
      setBanner((prev) =>
        prev?.kind === "rate_limit"
          ? prev.secondsLeft > 1
            ? { kind: "rate_limit", secondsLeft: prev.secondsLeft - 1 }
            : null
          : prev,
      );
    }, 1000);
    return () => clearTimeout(timer);
  }, [banner]);

  const validate = (): LoginFieldErrors => {
    const errors: LoginFieldErrors = {};
    const trimmedId = identifier.trim();
    if (!trimmedId) {
      errors.identifier = "Enter your email or username";
    } else if (trimmedId.length > 255) {
      errors.identifier = "Must be 255 characters or fewer";
    }

    if (!password) {
      errors.password = "Enter your password";
    } else if (password.length > 128) {
      errors.password = "Must be 128 characters or fewer";
    }
    return errors;
  };

  const submitLogin = async () => {
    const errors = validate();
    setFieldErrors(errors);
    setBanner(null);
    if (Object.keys(errors).length > 0) return;

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });

      if (res.ok) {
        const nextParam =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("next")
            : null;
        const safeNext =
          nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
            ? nextParam
            : "/market";
        router.push(safeNext);
        router.refresh();
        return;
      }

      if (res.status === 401) {
        setBanner({ kind: "invalid_credentials" });
        return;
      }

      if (res.status === 403) {
        setBanner({ kind: "account_disabled" });
        return;
      }

      if (res.status === 429) {
        const retryAfter = Number(res.headers.get("Retry-After")) || 150;
        setBanner({ kind: "rate_limit", secondsLeft: retryAfter });
        return;
      }

      if (res.status === 400) {
        const payload = (await res.json().catch(() => null)) as {
          details?: Array<{ path?: string[]; message?: string }>;
        } | null;
        const nextErrors: LoginFieldErrors = {};
        for (const issue of payload?.details ?? []) {
          const field = issue.path?.[0];
          if (field === "identifier") nextErrors.identifier = issue.message;
          if (field === "password") nextErrors.password = issue.message;
        }
        setFieldErrors(nextErrors);
        return;
      }

      setBanner({ kind: "server_error" });
    } catch {
      setBanner({ kind: "server_error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitLogin();
  };

  const highlightCredentials = banner?.kind === "invalid_credentials";

  return (
    <AuthSplitLayout nodeId="1297:30873" dataName="Login">
      <div className={styles.headingBlock}>
        <h1 className={styles.pageTitle}>Welcome back</h1>
        <p className={styles.pageSubtitle}>
          Sign in to access your preferences and suburb watchlist.
        </p>
      </div>

      <AuthAlertBanner banner={banner} onRetry={() => void submitLogin()} />

      <form className={styles.formStack} onSubmit={handleSubmit} noValidate>
        {/* Email or username */}
        <div className={styles.fieldGroup}>
          <label htmlFor="login-identifier" className={styles.fieldLabel}>
            Email or username
          </label>
          <div
            className={`${styles.inputShell} ${
              fieldErrors.identifier || highlightCredentials ? styles.inputShellError : ""
            } ${isSubmitting ? styles.inputShellDisabled : ""}`}
          >
            <span className={styles.inputIcon}>
              <UserIcon size={18} />
            </span>
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              disabled={isSubmitting}
              className={styles.textInput}
              placeholder="name@example.com or username"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (fieldErrors.identifier) {
                  setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                }
                if (banner?.kind === "invalid_credentials") setBanner(null);
              }}
            />
          </div>
          {fieldErrors.identifier && (
            <p className={styles.errorText}>{fieldErrors.identifier}</p>
          )}
        </div>

        {/* Password */}
        <div className={styles.fieldGroup}>
          <div className={styles.labelRow}>
            <label htmlFor="login-password" className={styles.fieldLabel}>
              Password
            </label>
            <Link href="/#footer" className={styles.inlineLink}>
              Forgot password?
            </Link>
          </div>
          <div
            className={`${styles.inputShell} ${
              fieldErrors.password || highlightCredentials ? styles.inputShellError : ""
            } ${isSubmitting ? styles.inputShellDisabled : ""}`}
          >
            <span className={styles.inputIcon}>
              <LockIcon size={18} />
            </span>
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              disabled={isSubmitting}
              className={styles.textInput}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
                if (banner?.kind === "invalid_credentials") setBanner(null);
              }}
            />
            <button
              type="button"
              className={styles.iconActionBtn}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              <EyeIcon size={18} crossed={showPassword} />
            </button>
          </div>
          {fieldErrors.password && (
            <p className={styles.errorText}>{fieldErrors.password}</p>
          )}
        </div>

        {/* Remember me */}
        <label className={styles.rememberRow}>
          <input
            type="checkbox"
            className={styles.rememberInput}
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
          />
          <span>Remember me on this device</span>
        </label>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={isSubmitBlocked}
          className={`${styles.submitBtn} ${
            isDisabledAccount || isRateLimited ? styles.submitBtnBlocked : ""
          } ${isSubmitting ? styles.submitBtnLoading : ""}`}
        >
          {isSubmitting ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              <span>Signing in...</span>
            </>
          ) : (
            <span>Sign in</span>
          )}
        </button>

        <p className={styles.switchPrompt}>
          Don&apos;t have an account?{" "}
          <Link href="/register" className={styles.switchLink}>
            Sign up
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
};
