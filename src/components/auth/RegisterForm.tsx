"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./authLayout.module.css";
import { AuthAlertBanner, type AuthErrorBannerState } from "./AuthAlertBanner";
import {
  AtSignIcon,
  CheckIcon,
  EyeIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from "./AuthIcons";
import { AuthSplitLayout } from "./AuthSplitLayout";

interface RegisterFieldErrors {
  name?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const USERNAME_REGEX = /^[a-z0-9_.]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function computePasswordStrength(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  return score;
}

export const RegisterForm: React.FC = () => {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [banner, setBanner] = useState<AuthErrorBannerState | null>(null);

  const isRateLimited = banner?.kind === "rate_limit" && banner.secondsLeft > 0;
  const isSubmitBlocked = isSubmitting || isRateLimited;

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

  const isNameValid = name.trim().length >= 1 && name.trim().length <= 100;
  const normalizedUsername = username.trim().toLowerCase();
  const isUsernameValid =
    normalizedUsername.length >= 3 &&
    normalizedUsername.length <= 50 &&
    USERNAME_REGEX.test(normalizedUsername);
  const isEmailValid = EMAIL_REGEX.test(email.trim()) && email.trim().length <= 255;
  const hasMin8 = password.length >= 8;
  const withinMax128 = password.length <= 128;
  const isPasswordValid = hasMin8 && withinMax128;
  const isConfirmValid = confirmPassword.length > 0 && confirmPassword === password;
  const strength = computePasswordStrength(password);

  const validate = (): RegisterFieldErrors => {
    const errors: RegisterFieldErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.name = "Full name is required";
    } else if (trimmedName.length > 100) {
      errors.name = "Full name must be 100 characters or fewer";
    }

    const trimmedUser = username.trim();
    if (trimmedUser.length < 3 || trimmedUser.length > 50) {
      errors.username = "Username must be 3–50 characters";
    } else if (!USERNAME_REGEX.test(trimmedUser)) {
      errors.username = "Use lowercase letters, numbers, underscore and dot only";
    }

    if (!isEmailValid) {
      errors.email = "Enter a valid email address";
    }

    if (!isPasswordValid) {
      errors.password = "Password must be 8 - 128 characters";
    }

    if (!confirmPassword || confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match";
    }

    return errors;
  };

  const submitRegister = async () => {
    const errors = validate();
    setFieldErrors(errors);
    setBanner(null);
    if (Object.keys(errors).length > 0) return;

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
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

      if (res.status === 409) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        const msg = payload?.error?.toLowerCase() ?? "";
        setBanner({ kind: "conflict" });
        setFieldErrors({
          username: msg.includes("username") ? "Already in use" : undefined,
          email: msg.includes("email") || !msg.includes("username") ? "Already in use" : undefined,
        });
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
        const nextErrors: RegisterFieldErrors = {};
        for (const issue of payload?.details ?? []) {
          const field = issue.path?.[0];
          if (field === "name") nextErrors.name = issue.message;
          if (field === "username") nextErrors.username = issue.message;
          if (field === "email") nextErrors.email = issue.message;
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
    void submitRegister();
  };

  return (
    <AuthSplitLayout nodeId="1297:30942" dataName="Register">
      <div className={styles.headingBlock}>
        <h1 className={styles.pageTitle}>Create your account</h1>
        <p className={styles.pageSubtitle}>
          Save your preferences and build your suburb watchlist.
        </p>
      </div>

      <AuthAlertBanner banner={banner} onRetry={() => void submitRegister()} />

      <form className={styles.formStack} onSubmit={handleSubmit} noValidate>
        {/* 1) Full name */}
        <div className={styles.fieldGroup}>
          <label htmlFor="register-name" className={styles.fieldLabel}>
            Full name
          </label>
          <div
            className={`${styles.inputShell} ${
              fieldErrors.name ? styles.inputShellError : ""
            } ${isSubmitting ? styles.inputShellDisabled : ""}`}
          >
            <span className={styles.inputIcon}>
              <UserIcon size={18} />
            </span>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              disabled={isSubmitting}
              className={styles.textInput}
              placeholder="Your full name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
              }}
            />
            {isNameValid && !fieldErrors.name && (
              <span className={styles.validIcon} aria-hidden="true">
                <CheckIcon size={14} />
              </span>
            )}
          </div>
          {fieldErrors.name && <p className={styles.errorText}>{fieldErrors.name}</p>}
        </div>

        {/* 2) Username */}
        <div className={styles.fieldGroup}>
          <label htmlFor="register-username" className={styles.fieldLabel}>
            Username
          </label>
          <div
            className={`${styles.inputShell} ${
              fieldErrors.username ? styles.inputShellError : ""
            } ${isSubmitting ? styles.inputShellDisabled : ""}`}
          >
            <span className={styles.inputIcon}>
              <AtSignIcon size={18} />
            </span>
            <input
              id="register-username"
              name="username"
              type="text"
              autoComplete="username"
              disabled={isSubmitting}
              className={styles.textInput}
              placeholder="yourname"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (fieldErrors.username) setFieldErrors((p) => ({ ...p, username: undefined }));
              }}
            />
            {isUsernameValid && !fieldErrors.username && (
              <span className={styles.validIcon} aria-hidden="true">
                <CheckIcon size={14} />
              </span>
            )}
          </div>
          {fieldErrors.username ? (
            <p className={styles.errorText}>{fieldErrors.username}</p>
          ) : (
            <p className={styles.helperCaption}>
              3-50 characters. Lowercase letters, numbers, underscore and dot only.
            </p>
          )}
        </div>

        {/* 3) Email address */}
        <div className={styles.fieldGroup}>
          <label htmlFor="register-email" className={styles.fieldLabel}>
            Email address
          </label>
          <div
            className={`${styles.inputShell} ${
              fieldErrors.email ? styles.inputShellError : ""
            } ${isSubmitting ? styles.inputShellDisabled : ""}`}
          >
            <span className={styles.inputIcon}>
              <MailIcon size={18} />
            </span>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              disabled={isSubmitting}
              className={styles.textInput}
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
            />
            {isEmailValid && !fieldErrors.email && (
              <span className={styles.validIcon} aria-hidden="true">
                <CheckIcon size={14} />
              </span>
            )}
          </div>
          {fieldErrors.email && <p className={styles.errorText}>{fieldErrors.email}</p>}
        </div>

        {/* 4) Password */}
        <div className={styles.fieldGroup}>
          <label htmlFor="register-password" className={styles.fieldLabel}>
            Password
          </label>
          <div
            className={`${styles.inputShell} ${
              fieldErrors.password ? styles.inputShellError : ""
            } ${isSubmitting ? styles.inputShellDisabled : ""}`}
          >
            <span className={styles.inputIcon}>
              <LockIcon size={18} />
            </span>
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              disabled={isSubmitting}
              className={styles.textInput}
              placeholder="Create a password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
            />
            {isPasswordValid && !fieldErrors.password && (
              <span className={styles.validIcon} aria-hidden="true">
                <CheckIcon size={14} />
              </span>
            )}
            <button
              type="button"
              className={styles.iconActionBtn}
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              <EyeIcon size={18} crossed={showPassword} />
            </button>
          </div>

          <div className={styles.strengthBars} aria-hidden="true">
            {[1, 2, 3, 4].map((seg) => {
              const filled = strength >= seg;
              const segColor = !filled
                ? "var(--color-neutral-50)"
                : strength >= 4
                  ? "var(--color-success-900)"
                  : "var(--color-primary-900)";
              return (
                <span
                  key={seg}
                  className={styles.strengthSegment}
                  style={{ background: segColor }}
                />
              );
            })}
          </div>

          {fieldErrors.password ? (
            <p className={styles.errorText}>{fieldErrors.password}</p>
          ) : (
            <div className={styles.passwordMetaRow}>
              <span className={styles.helperCaption} style={{ color: "var(--color-neutral-600)" }}>
                At least 8 characters.
              </span>
              <div className={styles.ruleList}>
                <span
                  className={styles.ruleBadge}
                  style={{
                    color: hasMin8 ? "var(--color-success-900)" : "var(--color-neutral-400)",
                  }}
                >
                  <CheckIcon size={12} />
                  <span>8+ characters</span>
                </span>
                <span
                  className={styles.ruleBadge}
                  style={{
                    color: withinMax128 ? "var(--color-success-900)" : "var(--color-danger-900)",
                  }}
                >
                  <CheckIcon size={12} />
                  <span>Max 128</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* 5) Confirm password */}
        <div className={styles.fieldGroup}>
          <label htmlFor="register-confirm-password" className={styles.fieldLabel}>
            Confirm password
          </label>
          <div
            className={`${styles.inputShell} ${
              fieldErrors.confirmPassword ? styles.inputShellError : ""
            } ${isSubmitting ? styles.inputShellDisabled : ""}`}
          >
            <span className={styles.inputIcon}>
              <LockIcon size={18} />
            </span>
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              disabled={isSubmitting}
              className={styles.textInput}
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                }
              }}
            />
            {isConfirmValid && !fieldErrors.confirmPassword && (
              <span className={styles.validIcon} aria-hidden="true">
                <CheckIcon size={14} />
              </span>
            )}
            <button
              type="button"
              className={styles.iconActionBtn}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              onClick={() => setShowConfirmPassword((prev) => !prev)}
            >
              <EyeIcon size={18} crossed={showConfirmPassword} />
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className={styles.errorText}>{fieldErrors.confirmPassword}</p>
          )}
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={isSubmitBlocked}
          className={`${styles.submitBtn} ${isRateLimited ? styles.submitBtnBlocked : ""} ${
            isSubmitting ? styles.submitBtnLoading : ""
          }`}
        >
          {isSubmitting ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              <span>Creating account...</span>
            </>
          ) : (
            <span>Create account</span>
          )}
        </button>

        <p className={styles.switchPrompt}>
          Already have an account?{" "}
          <Link href="/login" className={styles.switchLink}>
            Sign in
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
};
