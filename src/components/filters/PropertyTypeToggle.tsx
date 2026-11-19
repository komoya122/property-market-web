import React from "react";
import { PropertyType } from "@/types/market";
import homeStyles from "@/components/home/homeStyles";

interface PropertyTypeToggleProps {
  value: PropertyType;
  onChange: (value: PropertyType) => void;
}

export function PropertyTypeToggle({ value, onChange }: PropertyTypeToggleProps) {
  return (
    <div
      style={homeStyles.segmentedToggle}
      role="group"
      aria-label="Property type"
      data-node-id="115:61"
      data-name="Segmented Toggle"
    >
      {(["houses", "units"] as const).map((type) => {
        const isActive = value === type;
        return (
          <button
            type="button"
            key={type}
            data-node-id={type === "houses" ? "115:56" : "115:64"}
            data-name="Toggle Option"
            style={{
              ...homeStyles.toggleButton,
              ...(isActive
                ? {
                    ...homeStyles.toggleButtonActive,
                    background:
                      value === "units"
                        ? "var(--color-secondary-900)"
                        : "var(--color-primary-900)",
                  }
                : {}),
            }}
            aria-pressed={isActive}
            onClick={() => onChange(type)}
          >
            {type === "houses" ? "Houses" : "Units"}
          </button>
        );
      })}
    </div>
  );
}
