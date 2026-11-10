import React from "react";
import { PropertyType } from "@/types/market";
import homeStyles from "./homeStyles";

interface PropertyTypeToggleProps {
  value: PropertyType;
  onChange: (value: PropertyType) => void;
}

export function PropertyTypeToggle({ value, onChange }: PropertyTypeToggleProps) {
  return (
    <div style={homeStyles.segmentedToggle} role="group" aria-label="Property type">
      {(["houses", "units"] as const).map((type) => (
        <button
          type="button"
          key={type}
          style={{
            ...homeStyles.toggleButton,
            ...(value === type ? homeStyles.toggleButtonActive : {}),
          }}
          aria-pressed={value === type}
          onClick={() => onChange(type)}
        >
          {type === "houses" ? "Houses" : "Units"}
        </button>
      ))}
    </div>
  );
}
