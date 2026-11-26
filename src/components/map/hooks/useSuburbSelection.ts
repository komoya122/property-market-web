"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PropertyType, SuburbLeaderboardItem } from "@/types/market";
import type { QuickInspectData } from "../PanelDrawerDetailSuburb";

interface UseSuburbSelectionOptions {
  selectedSuburb: SuburbLeaderboardItem | null;
  propertyType: PropertyType;
  selectedYear?: string;
  isDrawerOpenProp?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
}

interface UseSuburbSelectionResult {
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  quickInspect: QuickInspectData | null;
  quickInspectError: string | null;
  isQuickInspectLoading: boolean;
  lastClickedFromMapRef: React.RefObject<string | null>;
  lastAutoZoomedSuburbRef: React.RefObject<string | null>;
}

export function useSuburbSelection({
  selectedSuburb,
  propertyType,
  selectedYear,
  isDrawerOpenProp,
  onDrawerOpenChange,
}: UseSuburbSelectionOptions): UseSuburbSelectionResult {
  const [internalDrawerOpen, setInternalDrawerOpen] = useState(false);
  const isDrawerOpen =
    isDrawerOpenProp !== undefined ? isDrawerOpenProp : internalDrawerOpen;

  const setIsDrawerOpen = useCallback(
    (open: boolean) => {
      if (isDrawerOpenProp === undefined) setInternalDrawerOpen(open);
      onDrawerOpenChange?.(open);
    },
    [isDrawerOpenProp, onDrawerOpenChange],
  );

  const [quickInspect, setQuickInspect] = useState<QuickInspectData | null>(null);
  const [quickInspectError, setQuickInspectError] = useState<string | null>(null);
  const [isQuickInspectLoading, setIsQuickInspectLoading] = useState(false);

  const lastClickedFromMapRef = useRef<string | null>(null);
  const lastAutoZoomedSuburbRef = useRef<string | null>(null);

  // Fetch quick-inspect data when selected suburb changes
  useEffect(() => {
    if (!selectedSuburb || !/^\d{5}$/.test(selectedSuburb.id)) {
      setQuickInspect(null);
      setQuickInspectError(null);
      setIsQuickInspectLoading(false);
      return;
    }

    const controller = new AbortController();
    setQuickInspect(null);
    setIsQuickInspectLoading(true);
    setQuickInspectError(null);

    const queryParams = new URLSearchParams({ property_type: propertyType });
    if (selectedYear) queryParams.set("year", selectedYear);

    fetch(
      `/api/suburbs/${encodeURIComponent(selectedSuburb.id)}/quick-inspect?${queryParams.toString()}`,
      { signal: controller.signal },
    )
      .then(async (response) => {
        if (!response.ok) {
          setQuickInspectError("Detailed suburb metrics could not be loaded.");
          return null;
        }
        return response.json() as Promise<{ data: QuickInspectData }>;
      })
      .then((result) => {
        if (result?.data) setQuickInspect(result.data);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Could not load quick-inspect profile:", error);
        setQuickInspectError("Detailed suburb metrics could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsQuickInspectLoading(false);
      });

    return () => controller.abort();
  }, [selectedSuburb?.id, propertyType, selectedYear]);

  return {
    isDrawerOpen,
    setIsDrawerOpen,
    quickInspect,
    quickInspectError,
    isQuickInspectLoading,
    lastClickedFromMapRef,
    lastAutoZoomedSuburbRef,
  };
}
