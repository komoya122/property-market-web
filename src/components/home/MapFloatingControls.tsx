import React from "react";
import homeStyles from "./homeStyles";

interface MapFloatingControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function MapFloatingControls({ onZoomIn, onZoomOut }: MapFloatingControlsProps) {
  return (
    <div style={homeStyles.zoomControls} aria-label="Map controls">
      <button type="button" style={homeStyles.zoomButton} onClick={onZoomIn} aria-label="Zoom in">
        <img src="/icons/map-plus.svg" width="10.5" height="10.5" alt="" />
      </button>
      <button type="button" style={homeStyles.zoomButton} onClick={onZoomOut} aria-label="Zoom out">
        <img src="/icons/map-minus.svg" width="10.5" height="1.5" alt="" />
      </button>
    </div>
  );
}
