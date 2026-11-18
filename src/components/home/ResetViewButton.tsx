import React from "react";
import homeStyles from "./homeStyles";

interface ResetViewButtonProps {
  onClick: () => void;
}

export function ResetViewButton({ onClick }: ResetViewButtonProps) {
  const [hovered, setHovered] = React.useState(false);

  return (
    <button
      type="button"
      style={{
        ...homeStyles.resetButton,
        color: hovered
          ? "var(--color-text)"
          : "var(--color-text-muted)",
        borderColor: hovered
          ? "var(--color-text-muted)"
          : "var(--color-border)",
        transition: "color var(--transition-fast), border-color var(--transition-fast)",
      }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-node-id="115:74"
      data-name="Button / Reset View"
    >
      <span
        style={{ display: "flex", alignItems: "center" }}
        aria-hidden="true"
        data-node-id="115:75"
        data-name="icon/refresh"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 13 13"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M11.75 6.75C11.7449 8.02217 11.299 9.25325 10.4882 10.2336C9.67739 11.2139 8.55181 11.8828 7.30317 12.1264C6.05453 12.37 4.76006 12.1732 3.64022 11.5696C2.52038 10.9659 1.64444 9.99273 1.16157 8.81575C0.678711 7.63877 0.618792 6.33079 0.992024 5.1146C1.36526 3.8984 2.14856 2.84919 3.20851 2.14568C4.26847 1.44217 5.53953 1.12786 6.80521 1.25628C8.07089 1.38471 9.25291 1.94792 10.15 2.85"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11.25 0.75V3.75H8.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span data-node-id="115:79">Reset view</span>
    </button>
  );
}
