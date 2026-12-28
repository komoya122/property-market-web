"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AustraliaState, PropertyType } from "@/types/market";
import { Sidebar } from "@/components/navigation/Sidebar";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import styles from "./profileLayout.module.css";
import { AccountInfoCard } from "./AccountInfoCard";
import { WatchlistCard } from "./WatchlistCard";
import { AppPreferencesCard } from "./AppPreferencesCard";
import { SecuritySessionCard } from "./SecuritySessionCard";
import {
  ProfileAuthRedirectCard,
  ProfileLoadErrorCard,
} from "./ProfileStateCards";
import type {
  ProfilePreferences,
  ProfileUser,
  ProfileWatchlistItem,
} from "./types";

interface ProfilePageClientProps {
  user: ProfileUser | null;
  initialPreferences: ProfilePreferences;
  watchlist: ProfileWatchlistItem[];
  loadError?: boolean;
}

export const ProfilePageClient: React.FC<ProfilePageClientProps> = ({
  user,
  initialPreferences,
  watchlist,
  loadError = false,
}) => {
  const router = useRouter();
  const [propertyType, setPropertyType] = useState<PropertyType>(
    initialPreferences.defaultPropertyType,
  );
  const [selectedState, setSelectedState] =
    useState<AustraliaState>("All Australia");
  const [searchQuery, setSearchQuery] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);

  return (
    <div className={styles.shell}>
      <Sidebar activeItemId="" propertyType={propertyType} />

      <div className={styles.mainColumn}>
        <HomeNavbar
          propertyType={propertyType}
          onPropertyTypeChange={setPropertyType}
          selectedState={selectedState}
          onStateChange={setSelectedState}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          showStateFilter={false}
          showYearFilter={false}
          onSelectSuggestion={(suggestion) => {
            router.push(`/suburbs/${suggestion.salCode2021}`);
          }}
        />

        <main className={styles.contentWrap}>
          {sessionExpired ? (
            <ProfileAuthRedirectCard />
          ) : loadError || !user ? (
            <ProfileLoadErrorCard />
          ) : (
            <>
              <nav className={styles.breadcrumb} aria-label="Breadcrumb">
                <Link href="/market" className={styles.breadcrumbLink}>
                  Dashboard
                </Link>
                <span aria-hidden="true">/</span>
                <span className={styles.breadcrumbCurrent}>Profile</span>
              </nav>

              <header className={styles.pageHeader}>
                <h1 className={styles.pageTitle}>Profile &amp; Preferences</h1>
                <p className={styles.pageSubtitle}>
                  Manage your account and set your app defaults.
                </p>
              </header>

              <div className={styles.grid}>
                <div className={styles.leftColumn}>
                  <AccountInfoCard user={user} />
                  <WatchlistCard items={watchlist} propertyType={propertyType} />
                </div>

                <div className={styles.rightColumn}>
                  <AppPreferencesCard
                    initialPreferences={initialPreferences}
                    onPreferencesSaved={(saved) =>
                      setPropertyType(saved.defaultPropertyType)
                    }
                    onUnauthorized={() => setSessionExpired(true)}
                  />
                  <SecuritySessionCard />
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};
