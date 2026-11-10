import React from "react";
import homeStyles from "./homeStyles";

interface ResetViewButtonProps {
  onClick: () => void;
}

export function ResetViewButton({ onClick }: ResetViewButtonProps) {
  return (
    <button type="button" style={homeStyles.resetButton} onClick={onClick}>
      <img src="/icons/icon-refresh.svg" width="12.5" height="12.9782" alt="" />
      <span>Reset view</span>
    </button>
  );
}
