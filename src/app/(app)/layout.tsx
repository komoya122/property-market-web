import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { AuthSessionProvider } from "@/components/auth/AuthSessionContext";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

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
    >
      {children}
    </AuthSessionProvider>
  );
}
