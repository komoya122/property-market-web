"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AustraliaState, PropertyType } from "@/types/market";
import { Sidebar } from "@/components/navigation/Sidebar";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { useAuthPreferences } from "@/components/auth/AuthSessionContext";
import styles from "./predictionLayout.module.css";
import {
  HouseOutlineIcon,
  RefreshIcon,
  TrendingUpIcon,
} from "./PredictionIcons";
import { PropertyPriceTab } from "./PropertyPriceTab";
import { PriceForecastTab } from "./PriceForecastTab";
import {
  INITIAL_FORECAST_FORM,
  INITIAL_PROPERTY_PRICE_FORM,
  type ForecastFormState,
  type PredictionResultStatus,
  type PredictionTab,
  type PropertyPriceFormState,
} from "./types";

interface PricePredictionClientProps {
  initialTab?: PredictionTab;
  initialPropertyStatus?: PredictionResultStatus;
  initialForecastStatus?: PredictionResultStatus;
}

export const PricePredictionClient: React.FC<PricePredictionClientProps> = ({
  initialTab = "property-price",
  initialPropertyStatus = "idle",
  initialForecastStatus = "idle",
}) => {
  const router = useRouter();
  const authPreferences = useAuthPreferences();
  const initialPropertyType: PropertyType =
    authPreferences?.defaultPropertyType === "units" ? "units" : "houses";
  const initialSelectedState: AustraliaState =
    authPreferences?.defaultState &&
    ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"].includes(
      authPreferences.defaultState,
    )
      ? (authPreferences.defaultState as AustraliaState)
      : "All Australia";

  const [propertyType, setPropertyType] = useState<PropertyType>(initialPropertyType);
  const [selectedState, setSelectedState] = useState<AustraliaState>(initialSelectedState);
  const [navSearchQuery, setNavSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<PredictionTab>(initialTab);

  const [propertyForm, setPropertyForm] = useState<PropertyPriceFormState>(
    INITIAL_PROPERTY_PRICE_FORM,
  );
  const [submittedPropertyForm, setSubmittedPropertyForm] = useState<PropertyPriceFormState>(
    INITIAL_PROPERTY_PRICE_FORM,
  );

  const [propertyStatus, setPropertyStatus] =
    useState<PredictionResultStatus>(initialPropertyStatus);

  const [forecastForm, setForecastForm] = useState<ForecastFormState>(INITIAL_FORECAST_FORM);
  const [submittedForecastForm, setSubmittedForecastForm] = useState<ForecastFormState>(
    INITIAL_FORECAST_FORM,
  );
  const [forecastStatus, setForecastStatus] =
    useState<PredictionResultStatus>(initialForecastStatus);

  const propertyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const forecastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (propertyTimerRef.current) clearTimeout(propertyTimerRef.current);
      if (forecastTimerRef.current) clearTimeout(forecastTimerRef.current);
    };
  }, []);

  const accentColor =
    propertyType === "units" ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const accentSoftBg =
    propertyType === "units" ? "var(--color-success-bg)" : "var(--color-table-row-selected)";

  const handlePropertyTypeChange = (nextType: PropertyType) => {
    setPropertyType(nextType);
    const defaultSubtype = nextType === "units" ? "Unit" : "House";
    setPropertyForm((prev) => ({ ...prev, subtype: defaultSubtype }));
    setSubmittedPropertyForm((prev) => ({ ...prev, subtype: defaultSubtype }));
    setForecastForm((prev) => ({ ...prev, subtype: defaultSubtype }));
    setSubmittedForecastForm((prev) => ({ ...prev, subtype: defaultSubtype }));
  };

  const handleResetForm = () => {
    if (propertyTimerRef.current) clearTimeout(propertyTimerRef.current);
    if (forecastTimerRef.current) clearTimeout(forecastTimerRef.current);
    setPropertyType("houses");
    setPropertyForm(INITIAL_PROPERTY_PRICE_FORM);
    setSubmittedPropertyForm(INITIAL_PROPERTY_PRICE_FORM);
    setPropertyStatus("idle");
    setForecastForm(INITIAL_FORECAST_FORM);
    setSubmittedForecastForm(INITIAL_FORECAST_FORM);
    setForecastStatus("idle");
  };

  const handlePredictPrice = () => {
    if (propertyTimerRef.current) clearTimeout(propertyTimerRef.current);
    setSubmittedPropertyForm(propertyForm);
    setPropertyStatus("loading");
    propertyTimerRef.current = setTimeout(() => {
      setPropertyStatus("ready");
    }, 650);
  };

  const handleRunForecast = () => {
    if (forecastTimerRef.current) clearTimeout(forecastTimerRef.current);
    setSubmittedForecastForm(forecastForm);
    setForecastStatus("loading");
    forecastTimerRef.current = setTimeout(() => {
      setForecastStatus("ready");
    }, 650);
  };

  return (
    <div
      className={styles.pageContainer}
      data-node-id={activeTab === "price-forecast" ? "1213:26014" : "1198:18166"}
      data-testid="price-prediction-page"
    >
      <Sidebar activeItemId="price-prediction" propertyType={propertyType} />

      <div className={styles.contentWrapper}>
        <HomeNavbar
          propertyType={propertyType}
          onPropertyTypeChange={handlePropertyTypeChange}
          selectedState={selectedState}
          onStateChange={setSelectedState}
          searchQuery={navSearchQuery}
          onSearchChange={setNavSearchQuery}
          showStateFilter={false}
          showYearFilter={false}
          onSelectSuggestion={(suggestion) => {
            router.push(
              `/suburbs/${encodeURIComponent(suggestion.salCode2021)}?type=${propertyType}`,
            );
          }}
        />

        <div className={styles.breadcrumb} data-node-id="1198:18168">
          Dashboard / Prediction
        </div>

        <header className={styles.heroSection}>
          <div className={styles.heroHeaderRow}>
            <h1 className={styles.pageTitle}>Price Prediction</h1>
            <button type="button" className={styles.resetBtn} onClick={handleResetForm}>
              <RefreshIcon size={16} />
              <span>Reset Form</span>
            </button>
          </div>
          <p className={styles.pageSubtitle}>
            Estimate a property&apos;s sale price from its location and features.
          </p>
        </header>

        {/* Model Tabs */}
        <div className={styles.tabsBar} role="tablist" aria-label="Prediction models">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "property-price"}
            className={`${styles.tabButton} ${
              activeTab === "property-price" ? styles.tabButtonActive : ""
            }`}
            style={{
              borderBottomColor:
                activeTab === "property-price" ? accentColor : "transparent",
            }}
            onClick={() => setActiveTab("property-price")}
          >
            <HouseOutlineIcon size={16} />
            <span>Property price</span>
            <span
              className={styles.mainBadge}
              style={{ background: accentSoftBg, color: accentColor }}
            >
              Main model
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "price-forecast"}
            className={`${styles.tabButton} ${
              activeTab === "price-forecast" ? styles.tabButtonActive : ""
            }`}
            style={{
              borderBottomColor:
                activeTab === "price-forecast" ? accentColor : "transparent",
            }}
            onClick={() => setActiveTab("price-forecast")}
          >
            <TrendingUpIcon size={14} />
            <span>Price forecast</span>
          </button>
        </div>

        {activeTab === "property-price" ? (
          <PropertyPriceTab
            propertyType={propertyType}
            form={propertyForm}
            submittedForm={submittedPropertyForm}
            resultStatus={propertyStatus}
            onChangeForm={setPropertyForm}
            onSubmit={handlePredictPrice}
          />
        ) : (
          <PriceForecastTab
            propertyType={propertyType}
            form={forecastForm}
            submittedForm={submittedForecastForm}
            resultStatus={forecastStatus}
            onChangeForm={setForecastForm}
            onSubmit={handleRunForecast}
          />
        )}
      </div>
    </div>
  );
};
