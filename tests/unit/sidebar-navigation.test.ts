import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Sidebar } from "@/components/navigation/Sidebar";

describe("Sidebar Navigation Component [FE 08]", () => {
  it("renders collapsed rail by default with accessible navigation landmarks", () => {
    const markup = renderToStaticMarkup(
      React.createElement(Sidebar, {
        defaultExpanded: false,
      })
    );

    expect(markup).toContain('data-name="Sidebar"');
    expect(markup).toContain('data-state="collapsed"');
    expect(markup).toContain('data-node-id="779:23475"');
    expect(markup).toContain('aria-label="Global Navigation Sidebar"');
    expect(markup).toContain('data-name="List Menu Sidebar"');
  });

  it("renders navigation items without Dashboard and with Market Explorer active by default", () => {
    const markup = renderToStaticMarkup(
      React.createElement(Sidebar, {
        defaultExpanded: false,
      })
    );

    expect(markup).toContain('aria-current="page"');
    expect(markup).toContain('aria-label="Market Explorer"');
    expect(markup).not.toContain('aria-label="Dashboard"');
    expect(markup).toContain("Market Explorer");
    expect(markup).toContain("Suburb Profile");
    expect(markup).toContain("Data Map");
  });

  it("renders user avatar and toggle button in collapsed mode", () => {
    const markup = renderToStaticMarkup(
      React.createElement(Sidebar, {
        userInitials: "AD",
        userName: "Adi",
        userRole: "Users",
        defaultExpanded: false,
      })
    );

    expect(markup).toContain("AD");
    expect(markup).toContain('href="/profile"');
    expect(markup).not.toContain('aria-label="Logout"');
    expect(markup).toContain('aria-label="Expand Sidebar"');
  });

  it("renders expanded mode with Brand Lockup and user full profile", () => {
    const markup = renderToStaticMarkup(
      React.createElement(Sidebar, {
        defaultExpanded: true,
        userInitials: "AD",
        userName: "Adi",
        userRole: "Users",
      })
    );

    expect(markup).toContain('data-state="expanded"');
    expect(markup).toContain('data-node-id="779:23474"');
    expect(markup).toContain('data-name="Brand Lockup"');
    expect(markup).toContain("Aussie Property");
    expect(markup).toContain("Market Intelligence Platform");
    expect(markup).toContain("Adi");
    expect(markup).toContain("Users");
    expect(markup).toContain('aria-label="Collapse Sidebar"');
  });
});
