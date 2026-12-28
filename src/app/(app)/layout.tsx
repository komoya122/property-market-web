import React from "react";
import { redirect } from "next/navigation";
import { extractSessionToken, getSessionUser } from "@/lib/auth/session";
import { getUserPreferences } from "@/lib/db/queries/auth";
import {
  AuthSessionProvider,
  type UserPreferencesSummary,
} from "@/components/auth/AuthSessionContext";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user = null;
  let preferences: UserPreferencesSummary | null = null;

  try {
    user = await getSessionUser();
    if (user) {
      const dbPrefs = await getUserPreferences(user.id);
      preferences = {
        defaultState: dbPrefs.defaultState ?? null,
        defaultPropertyType:
          dbPrefs.defaultPropertyType === "units" ? "units" : "houses",
        theme: dbPrefs.theme === "dark" ? "dark" : "light",
      };
    }
  } catch (error) {
    console.error("Failed to verify session in ProtectedAppLayout:", error);
    const rawToken = await extractSessionToken();
    if (!rawToken) {
      redirect("/");
    }
    return <AuthSessionProvider user={null}>{children}</AuthSessionProvider>;
  }

  if (!user) {
    redirect("/");
  }

  return (
    <AuthSessionProvider
      user={{
        username: user.username,
        name: user.name,
        role: user.role,
      }}
      preferences={preferences}
    >
      {children}
    </AuthSessionProvider>
  );
}
