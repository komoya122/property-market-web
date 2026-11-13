import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/home/ThemeToggle";
import { HomeNavbar } from "@/components/home/HomeNavbar";

describe("ThemeToggle Component", () => {
  it("renders light and dark toggle buttons with accessible attributes", () => {
    const markup = renderToStaticMarkup(React.createElement(ThemeToggle));

    expect(markup).toContain('data-name="Theme Toggle"');
    expect(markup).toContain('aria-label="Mode Terang"');
    expect(markup).toContain('aria-label="Mode Gelap"');
    expect(markup).toContain("Light");
    expect(markup).toContain("Dark");
  });

  it("is integrated into HomeNavbar controls", () => {
    const markup = renderToStaticMarkup(
      React.createElement(HomeNavbar, {
        propertyType: "houses",
        onPropertyTypeChange: () => {},
        selectedState: "All Australia",
        onStateChange: () => {},
        searchQuery: "",
        onSearchChange: () => {},
        onResetView: () => {},
      }),
    );

    expect(markup).toContain('data-name="Theme Toggle"');
    expect(markup).toContain('aria-label="Mode Terang"');
    expect(markup).toContain('aria-label="Mode Gelap"');
  });
});
