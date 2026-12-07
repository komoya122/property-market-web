"use client";

import React from "react";

interface SuburbInfoIconProps {
  title: string;
}

export const SuburbInfoIcon: React.FC<SuburbInfoIconProps> = ({ title }) => (
  <span
    title={title}
    aria-label={title}
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      color: "var(--color-neutral-500)",
      flexShrink: 0,
    }}
  >
    <svg
      width="16"
      height="16"
      viewBox="0 0 13.5 13.5"
      fill="none"
      aria-hidden="true"
      style={{ display: "block" }}
    >
      <path
        d="M12.75 6.75C12.75 10.0637 10.0637 12.75 6.75 12.75C3.43629 12.75 0.75 10.0637 0.75 6.75C0.75 3.43629 3.43629 0.75 6.75 0.75C10.0637 0.75 12.75 3.43629 12.75 6.75Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.75 9.95V6.35M6.75 3.95V3.96"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>
);
