"use client";

import React, { useMemo } from "react";
import type { PropertyType } from "@/types/market";
import styles from "./predictionLayout.module.css";
import { ForecastScopeForm } from "./ForecastScopeForm";
import { PriceForecastResult } from "./PriceForecastResult";
import { calculateForecastSeries } from "./predictionCalculators";
import {
  PredictionEmptyState,
  PredictionLoadingSkeleton,
} from "./PredictionResultStates";
import type { ForecastFormState, PredictionResultStatus } from "./types";

interface PriceForecastTabProps {
  propertyType: PropertyType;
  form: ForecastFormState;
  submittedForm: ForecastFormState;
  resultStatus?: PredictionResultStatus;
  onChangeForm: React.Dispatch<React.SetStateAction<ForecastFormState>>;
  onSubmit: () => void;
}

export const PriceForecastTab: React.FC<PriceForecastTabProps> = ({
  propertyType,
  form,
  submittedForm,
  resultStatus = "idle",
  onChangeForm,
  onSubmit,
}) => {
  const accentColor =
    propertyType === "units" ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const accentSoftBg =
    propertyType === "units" ? "var(--color-success-bg)" : "var(--color-table-row-selected)";

  const forecastModel = useMemo(
    () => calculateForecastSeries(submittedForm),
    [submittedForm],
  );

  return (
    <div className={styles.forecastGrid} data-node-id="1216:26649">
      <ForecastScopeForm
        form={form}
        resultStatus={resultStatus}
        accentColor={accentColor}
        accentSoftBg={accentSoftBg}
        onChangeForm={onChangeForm}
        onSubmit={onSubmit}
      />

      <section className={styles.card} data-node-id="1216:26742" aria-label="Price forecast">
        {resultStatus === "idle" ? (
          <PredictionEmptyState
            accentColor={accentColor}
            accentSoftBg={accentSoftBg}
            title="No forecast yet"
            description="Select a forecast scope and press Run forecast."
          />
        ) : resultStatus === "loading" ? (
          <PredictionLoadingSkeleton variant="price-forecast" />
        ) : (
          <PriceForecastResult
            submittedForm={submittedForm}
            forecastModel={forecastModel}
            accentColor={accentColor}
          />
        )}
      </section>
    </div>
  );
};
