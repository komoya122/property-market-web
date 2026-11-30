import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LandingPage } from "@/components/landing/LandingPage";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

describe("LandingPage Component [FE 09]", () => {
  it("renders Hero section with badge, headline, and interactive search bar", () => {
    const markup = renderToStaticMarkup(React.createElement(LandingPage));

    expect(markup).toContain('data-node-id="983:18086"');
    expect(markup).toContain("Australian Property Market Intelligence");
    expect(markup).toContain("Know the market before");
    expect(markup).toContain("make your move.");
    expect(markup).toContain("Search suburb, postcode or state");
    expect(markup).toContain("Explore map");
  });

  it("renders Intro and 3 Advantages Cards (Interactive map, Market movement, Scorecards)", () => {
    const markup = renderToStaticMarkup(React.createElement(LandingPage));

    expect(markup).toContain("Property intelligence,");
    expect(markup).toContain("01 · Interactive map");
    expect(markup).toContain("Every suburb, one map");
    expect(markup).toContain("02 · Market movement");
    expect(markup).toContain("Year-on-year, not guesswork");
    expect(markup).toContain("03 · Suburb scorecards");
    expect(markup).toContain("Bahrs Scrub");
    expect(markup).toContain("Acacia Ridge");
    expect(markup).toContain("Coopers Plains");
  });

  it("renders About, Stats, Advantages List, CTA Banner, and Footer", () => {
    const markup = renderToStaticMarkup(React.createElement(LandingPage));

    expect(markup).toContain("About PropMark");
    expect(markup).toContain("1,300+");
    expect(markup).toContain("Suburbs covered");
    expect(markup).toContain("Everything you need to");
    expect(markup).toContain("Suburb-level pricing");
    expect(markup).toContain("Honest data coverage");
    expect(markup).toContain("Start exploring the");
    expect(markup).toContain("/images/landing-pixel-map.svg");
    expect(markup).toContain("© 2026 PropMark. All rights reserved.");
  });
});
