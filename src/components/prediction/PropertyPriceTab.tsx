"use client";

import React, { useMemo } from "react";
import type { PropertyType } from "@/types/market";
import styles from "./predictionLayout.module.css";
import { calculatePropertyEstimate } from "./predictionCalculators";
import { PropertyDetailsForm } from "./PropertyDetailsForm";
import { PropertyPriceResult } from "./PropertyPriceResult";
import {
  PredictionEmptyState,
  PredictionLoadingSkeleton,
} from "./PredictionResultStates";
import type { PredictionResultStatus, PropertyPriceFormState } from "./types";

interface PropertyPriceTabProps {
  propertyType: PropertyType;
  form: PropertyPriceFormState;
  submittedForm: PropertyPriceFormState;
  resultStatus?: PredictionResultStatus;
  onChangeForm: React.Dispatch<React.SetStateAction<PropertyPriceFormState>>;
  onSubmit: () => void;
}

export const PropertyPriceTab: React.FC<PropertyPriceTabProps> = ({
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
  const accentMidBg =
    propertyType === "units" ? "var(--color-secondary-500)" : "var(--color-primary-500)";
  const accentLightBg =
    propertyType === "units" ? "var(--color-success-bg)" : "var(--color-table-row-selected)";

  const estimate = useMemo(
    () => calculatePropertyEstimate(submittedForm),
    [submittedForm],
  );

  return (
    <div className={styles.propertyGrid} data-node-id="1201:19588">
      <PropertyDetailsForm
        form={form}
        resultStatus={resultStatus}
        accentColor={accentColor}
        accentSoftBg={accentSoftBg}
        onChangeForm={onChangeForm}
        onSubmit={onSubmit}
      />

      <section className={styles.card} data-node-id="1201:19740" aria-label="Estimated price">
        {resultStatus === "idle" ? (
          <PredictionEmptyState
            accentColor={accentColor}
            accentSoftBg={accentSoftBg}
            title="No prediction yet"
            description="Fill in the property details and press Predict price."
          />
        ) : resultStatus === "loading" ? (
          <PredictionLoadingSkeleton variant="property-price" />
        ) : (
          <PropertyPriceResult
            submittedForm={submittedForm}
            estimate={estimate}
            accentColor={accentColor}
            accentSoftBg={accentSoftBg}
            accentMidBg={accentMidBg}
            accentLightBg={accentLightBg}
          />
        )}
      </section>
    </div>
  );
};
