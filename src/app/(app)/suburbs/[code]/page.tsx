import React from "react";
import type { PropertyType } from "@/types/market";
import { getQuickInspect } from "@/lib/db/queries/analytics";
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
  const initialPropertyType: PropertyType =
    query.type === "units" ? "units" : "houses";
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
