"use client";

import React, { createContext, useContext } from "react";

export interface SessionUserSummary {
  username: string;
  name: string;
  role: "user" | "admin";
}

const AuthSessionContext = createContext<SessionUserSummary | null>(null);

export function AuthSessionProvider({
  user,
  children,
}: {
  user: SessionUserSummary | null;
  children: React.ReactNode;
}) {
  return (
    <AuthSessionContext.Provider value={user}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function useAuthSessionUser(): SessionUserSummary | null {
  return useContext(AuthSessionContext);
}
