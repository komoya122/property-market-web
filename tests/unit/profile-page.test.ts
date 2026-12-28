import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AccountInfoCard } from "@/components/profile/AccountInfoCard";
import { WatchlistCard } from "@/components/profile/WatchlistCard";
import { AppPreferencesCard } from "@/components/profile/AppPreferencesCard";
import { SecuritySessionCard } from "@/components/profile/SecuritySessionCard";
import {
  ProfileAuthRedirectCard,
  ProfileLoadErrorCard,
} from "@/components/profile/ProfileStateCards";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe("User Profile & Preferences components", () => {
  it("renders AccountInfoCard with user details, initials, and role/status badges", () => {
    const markup = renderToStaticMarkup(
      React.createElement(AccountInfoCard, {
        user: {
          id: "u1",
          username: "adi_wirata",
          email: "adi@example.com",
          name: "Adi Wirata",
          role: "user",
          isActive: true,
          createdAt: "2026-03-12T00:00:00.000Z",
        },
      }),
    );

    expect(markup).toContain("Account information");
    expect(markup).toContain("AW");
    expect(markup).toContain("Adi Wirata");
    expect(markup).toContain("@adi_wirata");
    expect(markup).toContain("adi@example.com");
    expect(markup).toContain("Active");
    expect(markup).toContain("Edit profile");
  });

  it("renders WatchlistCard with suburb items and empty state", () => {
    const populatedMarkup = renderToStaticMarkup(
      React.createElement(WatchlistCard, {
        propertyType: "houses",
        items: [
          {
            id: 1,
            salCode2021: "31670",
            suburbName: "Pimpama",
            stateCode: "QLD",
            stateName: "Queensland",
            housesMedianPrice: 598000,
            unitsMedianPrice: 440000,
            yoyChange: 0.023,
          },
        ],
      }),
    );

    expect(populatedMarkup).toContain("My watchlist");
    expect(populatedMarkup).toContain("1 suburb");
    expect(populatedMarkup).toContain("Pimpama");
    expect(populatedMarkup).toContain("QLD");
    expect(populatedMarkup).toContain("$598k");
    expect(populatedMarkup).toContain("+2.3%");
    expect(populatedMarkup).toContain('href="/suburbs/31670"');

    const emptyMarkup = renderToStaticMarkup(
      React.createElement(WatchlistCard, {
        propertyType: "houses",
        items: [],
      }),
    );

    expect(emptyMarkup).toContain("0 suburbs");
    expect(emptyMarkup).toContain("No suburbs yet");
    expect(emptyMarkup).toContain("Explore the market");
  });

  it("renders AppPreferencesCard with default state, property type toggle, and Light/Dark theme cards", () => {
    const markup = renderToStaticMarkup(
      React.createElement(AppPreferencesCard, {
        initialPreferences: {
          defaultState: null,
          defaultPropertyType: "houses",
          theme: "light",
        },
      }),
    );

    expect(markup).toContain("App preferences");
    expect(markup).toContain("All Australia");
    expect(markup).toContain("Houses");
    expect(markup).toContain("Units");
    expect(markup).toContain('aria-checked="true"');
    expect(markup).toContain("Light");
    expect(markup).toContain("Dark");
    expect(markup).toContain("Save changes");
  });

  it("renders SecuritySessionCard with password row, active session indicator, and Sign out button", () => {
    const markup = renderToStaticMarkup(
      React.createElement(SecuritySessionCard),
    );

    expect(markup).toContain("Security &amp; session");
    expect(markup).toContain("Change password");
    expect(markup).toContain("Current session");
    expect(markup).toContain('aria-label="Sign out"');
  });

  it("renders ProfileAuthRedirectCard and ProfileLoadErrorCard states", () => {
    const authMarkup = renderToStaticMarkup(
      React.createElement(ProfileAuthRedirectCard),
    );
    expect(authMarkup).toContain("Please sign in to continue");
    expect(authMarkup).toContain("Go to Sign in");
    expect(authMarkup).toContain("Redirecting in 3 seconds...");

    const errorMarkup = renderToStaticMarkup(
      React.createElement(ProfileLoadErrorCard),
    );
    expect(errorMarkup).toContain("couldn&#x27;t load your profile");
    expect(errorMarkup).toContain("Try again");
  });
});
