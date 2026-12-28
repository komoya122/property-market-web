"use client";

import React from "react";
import { ProfilePageClient } from "@/components/profile/ProfilePageClient";

export default function ProfileErrorBoundary() {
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
