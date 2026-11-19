"use client";

import React, { useEffect, useState } from "react";
import homeStyles from "@/components/home/homeStyles";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const storedTheme = localStorage.getItem("theme");
      if (storedTheme === "dark" || storedTheme === "light") {
        setTheme(storedTheme);
        return;
      }
    } catch {
      // Ignored
    }
    const docTheme = document.documentElement.getAttribute("data-theme") as "light" | "dark" | null;
    if (docTheme === "dark" || docTheme === "light") {
      setTheme(docTheme);
    } else {
      setTheme("light");
    }
  }, []);

  const handleSelectTheme = (nextTheme: "light" | "dark") => {
    setTheme(nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("theme", nextTheme);
    } catch {
      // Ignored for restricted storage environments
    }
  };

  return (
    <div
      style={homeStyles.segmentedToggle}
      role="group"
      aria-label="Theme mode toggle (Light / Dark)"
      data-node-id="115:80"
      data-name="Theme Toggle"
    >
      <button
        type="button"
        data-name="Toggle Light"
        aria-label="Mode Terang"
        title="Mode Terang"
        aria-pressed={mounted ? theme === "light" : true}
        style={{
          ...homeStyles.toggleButton,
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          ...(mounted && theme === "light" ? homeStyles.toggleButtonActive : {}),
        }}
        onClick={() => handleSelectTheme("light")}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
        <span>Light</span>
      </button>

      <button
        type="button"
        data-name="Toggle Dark"
        aria-label="Mode Gelap"
        title="Mode Gelap"
        aria-pressed={mounted ? theme === "dark" : false}
        style={{
          ...homeStyles.toggleButton,
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          ...(mounted && theme === "dark" ? homeStyles.toggleButtonActive : {}),
        }}
        onClick={() => handleSelectTheme("dark")}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
        <span>Dark</span>
      </button>
    </div>
  );
}
