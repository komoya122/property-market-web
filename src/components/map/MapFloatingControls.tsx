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
  border: "1px solid var(--color-neutral-100)",
  borderRadius: "var(--radius-md)",
  background: "var(--color-bg)",
  color: "var(--color-neutral-900)",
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
        <img src="/icons/map-plus.svg" width="10.5" height="10.5" alt="" />
      </button>
      <button type="button" style={buttonStyle} onClick={onZoomOut} aria-label="Zoom out">
        <img src="/icons/map-minus.svg" width="10.5" height="1.5" alt="" />
      </button>
    </div>
  );
}
