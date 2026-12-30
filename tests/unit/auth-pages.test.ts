import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
const mockGetSessionUser = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock("@/lib/auth/session", () => ({
  getSessionUser: () => mockGetSessionUser(),
}));

import ProtectedAppLayout from "@/app/(app)/layout";
import { LoginForm } from "@/components/auth/LoginForm";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { AuthAlertBanner } from "@/components/auth/AuthAlertBanner";

describe("Auth Pages [FE 11]", () => {
  it("renders Login page matching Figma 1297:30873", () => {
    const markup = renderToStaticMarkup(React.createElement(LoginForm));

    expect(markup).toContain('data-node-id="1297:30873"');
    expect(markup).toContain("Welcome back");
    expect(markup).toContain("Email or username");
    expect(markup).toContain("Password");
    expect(markup).toContain("Forgot password?");
    expect(markup).toContain("Remember me on this device");
    expect(markup).toContain("Sign in");
    expect(markup).toContain('href="/register"');
    expect(markup).toContain("By signing in, you agree to our Terms of Service and Privacy Policy.");
    expect(markup).toContain("Know any Australian suburb in seconds.");
    expect(markup).toContain("/images/auth-hero-bg.png");
    expect(markup).not.toContain("figma.com/api/mcp/asset");
  });

  it("renders Register page matching Figma 1297:30942", () => {
    const markup = renderToStaticMarkup(React.createElement(RegisterForm));

    expect(markup).toContain('data-node-id="1297:30942"');
    expect(markup).toContain("Create your account");
    expect(markup).toContain("By creating an account, you agree to our Terms of Service and Privacy Policy.");
    expect(markup).toContain("Full name");
    expect(markup).toContain("Username");
    expect(markup).toContain("Email address");
    expect(markup).toContain("Password");
    expect(markup).toContain("Confirm password");
    expect(markup).toContain("8+ characters");
    expect(markup).toContain("Max 128");
    expect(markup).toContain('href="/login"');
    expect(markup).toContain("/images/auth-hero-bg.png");
    expect(markup).not.toContain("figma.com/api/mcp/asset");
  });

  it("renders all auth error banner variants matching Figma 1285:20948 & 1287:29983", () => {
    const invalid = renderToStaticMarkup(
      React.createElement(AuthAlertBanner, { banner: { kind: "invalid_credentials" } }),
    );
    expect(invalid).toContain("Incorrect email, username or password. Please try again.");

    const disabled = renderToStaticMarkup(
      React.createElement(AuthAlertBanner, { banner: { kind: "account_disabled" } }),
    );
    expect(disabled).toContain("This account has been disabled.");

    const rateLimit = renderToStaticMarkup(
      React.createElement(AuthAlertBanner, { banner: { kind: "rate_limit", secondsLeft: 150 } }),
    );
    expect(rateLimit).toContain("Try again in 02:30");

    const conflict = renderToStaticMarkup(
      React.createElement(AuthAlertBanner, { banner: { kind: "conflict" } }),
    );
    expect(conflict).toContain("This email or username is already registered.");
    expect(conflict).toContain("Sign in instead");

    const serverErr = renderToStaticMarkup(
      React.createElement(AuthAlertBanner, { banner: { kind: "server_error" }, onRetry: () => {} }),
    );
    expect(serverErr).toContain("Something went wrong on our side. Please try again.");
    expect(serverErr).toContain("Try again");
  });

  it("redirects unauthenticated users back to landing page (/) in ProtectedAppLayout", async () => {
    mockRedirect.mockClear();
    mockGetSessionUser.mockResolvedValueOnce(null);

    await expect(
      ProtectedAppLayout({ children: React.createElement("div", null, "Secret") }),
    ).rejects.toThrow("NEXT_REDIRECT:/");
    expect(mockRedirect).toHaveBeenCalledWith("/");
  });

  it("renders protected children when user session is valid", async () => {
    mockRedirect.mockClear();
    mockGetSessionUser.mockResolvedValueOnce({
      id: "user-1",
      username: "admin",
      email: "admin@propmark.com.au",
      name: "Platform Admin",
      role: "admin",
      isActive: true,
      createdAt: new Date(),
    });

    const result = await ProtectedAppLayout({
      children: React.createElement("div", null, "Protected Content"),
    });
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(renderToStaticMarkup(result)).toContain("Protected Content");
  });
});
