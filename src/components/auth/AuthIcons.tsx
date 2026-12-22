import React from "react";

export function UserIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="5.5" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3.5 15.25C3.5 12.6 5.96 10.75 9 10.75C12.04 10.75 14.5 12.6 14.5 15.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AtSignIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M12 9V10.5C12 11.6 12.8 12.3 13.8 12.3C15.1 12.3 15.8 11 15.8 9C15.8 5.2 12.8 2.25 9 2.25C5.2 2.25 2.25 5.2 2.25 9C2.25 12.8 5.2 15.75 9 15.75C10.5 15.75 11.9 15.3 13 14.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MailIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="2.25" y="3.75" width="13.5" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3 5L9 9.5L15 5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LockIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <rect x="3.25" y="8" width="11.5" height="7.75" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M5.75 8V5.75C5.75 3.95 7.2 2.5 9 2.5C10.8 2.5 12.25 3.95 12.25 5.75V8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EyeIcon({ size = 18, crossed = false }: { size?: number; crossed?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M1.75 9C3.2 5.95 5.9 4.25 9 4.25C12.1 4.25 14.8 5.95 16.25 9C14.8 12.05 12.1 13.75 9 13.75C5.9 13.75 3.2 12.05 1.75 9Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="9" r="2.25" stroke="currentColor" strokeWidth="1.4" />
      {crossed && (
        <path d="M3 15L15 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function CheckIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M3 7.3L5.6 9.9L11 4.3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function QuoteMarkIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path
        d="M8.5 6H5.2C4.54 6 4 6.54 4 7.2V10.5C4 11.16 4.54 11.7 5.2 11.7H7.6V13.2C7.6 14.4 6.7 15.4 5.5 15.6L4.9 15.7C4.55 15.76 4.3 16.07 4.3 16.42C4.3 16.86 4.68 17.2 5.12 17.14C7.65 16.8 9.6 14.7 9.6 12.1V7.2C9.6 6.54 9.1 6 8.5 6Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M16.9 6H13.6C12.94 6 12.4 6.54 12.4 7.2V10.5C12.4 11.16 12.94 11.7 13.6 11.7H16V13.2C16 14.4 15.1 15.4 13.9 15.6L13.3 15.7C12.95 15.76 12.7 16.07 12.7 16.42C12.7 16.86 13.08 17.2 13.52 17.14C16.05 16.8 18 14.7 18 12.1V7.2C18 6.54 17.5 6 16.9 6Z"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}

export function AlertCircleIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 4.8V8.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="11.1" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function ClockIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 4.7V8.2L10.4 9.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BanIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.6 3.6L12.4 12.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function ServerErrorIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2.25" y="2.75" width="11.5" height="4.25" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
      <rect x="2.25" y="9" width="11.5" height="4.25" rx="1.2" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="4.6" cy="4.9" r="0.7" fill="currentColor" />
      <circle cx="4.6" cy="11.1" r="0.7" fill="currentColor" />
    </svg>
  );
}
