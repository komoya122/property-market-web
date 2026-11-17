import { useEffect, useState } from "react";
import type { SuburbLeaderboardItem } from "@/types/market";
import type { QuickInspectData } from "./PanelDrawerDetailSuburb";

export function useQuickInspect(featuredSuburb: SuburbLeaderboardItem | null) {
  const [quickInspect, setQuickInspect] = useState<QuickInspectData | null>(null);
  const [quickInspectError, setQuickInspectError] = useState<string | null>(null);
  const [isQuickInspectLoading, setIsQuickInspectLoading] = useState(false);

  useEffect(() => {
    if (!featuredSuburb || !/^\d{5}$/.test(featuredSuburb.id)) {
      setQuickInspect(null);
      setQuickInspectError(null);
      setIsQuickInspectLoading(false);
      return;
    }

    const controller = new AbortController();
    setQuickInspect(null);
    setIsQuickInspectLoading(true);
    setQuickInspectError(null);

    fetch(`/api/suburbs/${encodeURIComponent(featuredSuburb.id)}/quick-inspect`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          setQuickInspectError("Detailed suburb metrics could not be loaded.");
          return null;
        }
        return response.json() as Promise<{ data: QuickInspectData }>;
      })
      .then((result) => {
        if (result?.data) {
          setQuickInspect(result.data);
        }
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
  }, [featuredSuburb]);

  return {
    quickInspect,
    quickInspectError,
    isQuickInspectLoading,
  };
}
