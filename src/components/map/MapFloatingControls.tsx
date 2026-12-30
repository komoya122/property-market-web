import React from "react";

interface MapFloatingControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
}

const controlsStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 8,
  flexShrink: 0,
};

const buttonStyle: React.CSSProperties = {
  display: "grid",
  width: 32,
  height: 32,
  placeItems: "center",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg)",
  color: "var(--color-text)",
  boxShadow: "var(--shadow-xs)",
  cursor: "pointer",
};

export function MapFloatingControls({
  onZoomIn,
  onZoomOut,
}: MapFloatingControlsProps) {
  return (
    <div style={controlsStyle} role="group" aria-label="Map zoom controls">
      <button type="button" style={buttonStyle} onClick={onZoomIn} aria-label="Zoom in">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M6 1.5V10.5M1.5 6H10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      <button type="button" style={buttonStyle} onClick={onZoomOut} aria-label="Zoom out">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="M1.5 6H10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
