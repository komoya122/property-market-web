import React from "react";
import type { PropertyType } from "@/types/market";
import { getQuickInspect } from "@/lib/db/queries/analytics";
import { getSessionUser } from "@/lib/auth/session";
import { getUserPreferences } from "@/lib/db/queries/auth";
import { SuburbDetailPageClient } from "@/components/suburb/SuburbDetailPageClient";

export const dynamic = "force-dynamic";

interface SuburbDetailPageProps {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ type?: string; year?: string }>;
}

export default async function SuburbDetailPage({
  params,
  searchParams,
}: SuburbDetailPageProps) {
  const { code } = await params;
  const query = await searchParams;
  let defaultPropertyType: PropertyType = "houses";
  if (query.type !== "houses" && query.type !== "units") {
    try {
      const user = await getSessionUser();
      if (user) {
        const prefs = await getUserPreferences(user.id);
        defaultPropertyType = prefs.defaultPropertyType === "units" ? "units" : "houses";
      }
    } catch {
      // Fallback to houses
    }
  }
  const initialPropertyType: PropertyType =
    query.type === "units"
      ? "units"
      : query.type === "houses"
        ? "houses"
        : defaultPropertyType;
  const initialYear = query.year || "2026";

  const initialData = await getQuickInspect(code, {
    propertyType: initialPropertyType,
    year: Number(initialYear) || 2026,
  });

  return (
    <SuburbDetailPageClient
      salCode={code}
      initialPropertyType={initialPropertyType}
      initialYear={initialYear}
      initialData={initialData}
    />
  );
}
