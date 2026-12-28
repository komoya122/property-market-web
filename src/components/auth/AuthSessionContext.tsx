"use client";

import React, { createContext, useContext, useEffect } from "react";

export interface SessionUserSummary {
  username: string;
  name: string;
  role: "user" | "admin";
}

export interface UserPreferencesSummary {
  defaultState: string | null;
  defaultPropertyType: "houses" | "units";
  theme: "light" | "dark";
}

interface AuthContextValue {
  user: SessionUserSummary | null;
  preferences: UserPreferencesSummary | null;
}

const AuthSessionContext = createContext<AuthContextValue>({
  user: null,
  preferences: null,
});

export function AuthSessionProvider({
  user,
  preferences = null,
  children,
}: {
  user: SessionUserSummary | null;
  preferences?: UserPreferencesSummary | null;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!preferences?.theme) return;
    const activeTheme = preferences.theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", activeTheme);
    if (activeTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    try {
      localStorage.setItem("theme", activeTheme);
    } catch {
      // Ignore storage errors
    }
  }, [preferences?.theme]);

  return (
    <AuthSessionContext.Provider value={{ user, preferences }}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function useAuthSessionUser(): SessionUserSummary | null {
  return useContext(AuthSessionContext).user;
}

export function useAuthPreferences(): UserPreferencesSummary | null {
  return useContext(AuthSessionContext).preferences;
}
