import React from "react";
import homeStyles from "./homeStyles";

interface SuburbSearchBoxProps {
  value: string;
  onChange: (value: string) => void;
}

export function SuburbSearchBox({ value, onChange }: SuburbSearchBoxProps) {
  return (
    <label style={homeStyles.searchWrap}>
      <span style={{ position: "absolute", left: 8 }} aria-hidden="true">
        <img src="/icons/icon-search.svg" width="13" height="13" alt="" />
      </span>
      <input
        style={homeStyles.searchInput}
        type="search"
        placeholder="Search suburb"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Search suburb"
      />
    </label>
  );
}
