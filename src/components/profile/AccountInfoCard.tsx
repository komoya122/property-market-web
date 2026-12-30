"use client";

import React, { useState } from "react";
import styles from "./profileLayout.module.css";
import {
  AtSignIcon,
  CalendarIcon,
  EditPencilIcon,
  MailIcon,
  UserOutlineIcon,
} from "./ProfileIcons";
import type { ProfileUser } from "./types";

interface AccountInfoCardProps {
  user: ProfileUser;
}

function computeInitials(nameOrUsername: string): string {
  const cleaned = nameOrUsername.trim();
  if (!cleaned) return "U";
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

function formatMemberSince(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const AccountInfoCard: React.FC<AccountInfoCardProps> = ({ user }) => {
  const [showEditNote, setShowEditNote] = useState(false);
  const initials = computeInitials(user.name || user.username);
  const roleLabel = user.role === "admin" ? "Admin" : "User";

  return (
    <section
      className={styles.card}
      aria-labelledby="account-info-heading"
      data-node-id="1309:18716"
    >
      <h2 id="account-info-heading" className={styles.cardTitle}>
        Account information
      </h2>

      <div className={styles.avatarBlock}>
        <div className={styles.avatarCircle} aria-hidden="true">
          {initials}
        </div>
        <p className={styles.accountName}>{user.name || user.username}</p>
        <p className={styles.accountHandle}>@{user.username}</p>
        <div className={styles.badgeRow}>
          <span className={styles.roleBadge}>
            <UserOutlineIcon />
            {roleLabel}
          </span>
          <span className={styles.activeBadge}>
            <span className={styles.statusDot} aria-hidden="true" />
            {user.isActive ? "Active" : "Inactive"}
          </span>
        </div>
      </div>

      <div className={styles.metaList}>
        <div className={styles.metaRow}>
          <span className={styles.metaLabel}>
            <UserOutlineIcon />
            Full name
          </span>
          <span className={styles.metaValue}>{user.name || "-"}</span>
        </div>
        <div className={styles.metaRow}>
          <span className={styles.metaLabel}>
            <AtSignIcon />
            Username
          </span>
          <span className={styles.metaValue}>{user.username}</span>
        </div>
        <div className={styles.metaRow}>
          <span className={styles.metaLabel}>
            <MailIcon />
            Email
          </span>
          <span className={styles.metaValue} title={user.email}>
            {user.email}
          </span>
        </div>
        <div className={styles.metaRow}>
          <span className={styles.metaLabel}>
            <CalendarIcon />
            Member since
          </span>
          <span className={styles.metaValue}>{formatMemberSince(user.createdAt)}</span>
        </div>
      </div>

      <div style={{ marginTop: "auto" }}>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={() => setShowEditNote((prev) => !prev)}
        >
          <EditPencilIcon />
          Edit profile
        </button>
      </div>

      {showEditNote && (
        <div className={styles.infoBanner} role="status">
          Account details are managed by your workspace administrator.
        </div>
      )}
    </section>
  );
};
