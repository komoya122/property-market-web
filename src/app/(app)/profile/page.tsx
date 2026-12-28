import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getUserPreferences } from "@/lib/db/queries/auth";
import { listUserWatchlist } from "@/lib/db/queries/watchlist";
import { ProfilePageClient } from "@/components/profile/ProfilePageClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  let user = null;
  let dbLoadFailed = false;

  try {
    user = await getSessionUser();
  } catch (error) {
    console.error("Failed to verify session for profile page:", error);
    dbLoadFailed = true;
  }

  if (!dbLoadFailed && !user) {
    redirect("/");
  }

  if (dbLoadFailed || !user) {
    return (
      <ProfilePageClient
        user={null}
        initialPreferences={{
          defaultState: null,
          defaultPropertyType: "houses",
          theme: "light",
        }}
        watchlist={[]}
        loadError
      />
    );
  }

  try {
    const [preferences, watchlistItems] = await Promise.all([
      getUserPreferences(user.id),
      listUserWatchlist(user.id),
    ]);

    return (
      <ProfilePageClient
        user={{
          id: user.id,
          username: user.username,
          email: user.email,
          name: user.name,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt.toISOString(),
        }}
        initialPreferences={{
          defaultState: preferences.defaultState ?? null,
          defaultPropertyType:
            preferences.defaultPropertyType === "units" ? "units" : "houses",
          theme: preferences.theme === "dark" ? "dark" : "light",
        }}
        watchlist={watchlistItems.map((item) => ({
          id: item.id,
          salCode2021: item.salCode2021,
          suburbName: item.suburbName,
          stateCode: item.stateCode,
          stateName: item.stateName,
          housesMedianPrice: item.marketSummary.housesMedianPrice,
          unitsMedianPrice: item.marketSummary.unitsMedianPrice,
          yoyChange: item.marketSummary.yoyChange,
        }))}
      />
    );
  } catch (error) {
    console.error("Failed to load profile page data:", error);
    return (
      <ProfilePageClient
        user={null}
        initialPreferences={{
          defaultState: null,
          defaultPropertyType: "houses",
          theme: "light",
        }}
        watchlist={[]}
        loadError
      />
    );
  }
}
