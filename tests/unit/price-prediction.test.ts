import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

import { PricePredictionClient } from "@/components/prediction/PricePredictionClient";

describe("Price Prediction Page [FE 10]", () => {
  it("renders empty state and Location/Property defaults before user predicts (Figma 1167:21990)", () => {
    const propertyIdle = renderToStaticMarkup(
      React.createElement(PricePredictionClient, { initialTab: "property-price" }),
    );
    expect(propertyIdle).toContain('data-node-id="1167:21990"');
    expect(propertyIdle).toContain("No prediction yet");
    expect(propertyIdle).toContain("Fill in the property details and press Predict price.");
    // Postcode disabled until suburb selected
    expect(propertyIdle).toContain('id="prediction-postcode"');
    expect(propertyIdle).toContain("Select a suburb first");
    // Land size uses example placeholder
    expect(propertyIdle).toContain('placeholder="e.g. 650"');
    // Bedrooms & Bathrooms default to 0
    expect(propertyIdle).toContain(">0<");

    const forecastIdle = renderToStaticMarkup(
      React.createElement(PricePredictionClient, { initialTab: "price-forecast" }),
    );
    expect(forecastIdle).toContain('data-node-id="1167:21990"');
    expect(forecastIdle).toContain("No forecast yet");
    expect(forecastIdle).toContain("Select a forecast scope and press Run forecast.");
  });

  it("renders loading skeleton state while waiting for model result (Figma 1167:22228)", () => {
    const loadingMarkup = renderToStaticMarkup(
      React.createElement(PricePredictionClient, {
        initialTab: "property-price",
        initialPropertyStatus: "loading",
      }),
    );

    expect(loadingMarkup).toContain('data-node-id="1167:22228"');
    expect(loadingMarkup).toContain('aria-busy="true"');
    expect(loadingMarkup).toContain("Predicting...");
  });

  it("renders Property Price result when ready matching Figma 1198:18166", () => {
    const markup = renderToStaticMarkup(
      React.createElement(PricePredictionClient, {
        initialTab: "property-price",
        initialPropertyStatus: "ready",
      }),
    );

    expect(markup).toContain('data-testid="price-prediction-page"');
    expect(markup).toContain("Dashboard / Prediction");
    expect(markup).toContain("Price Prediction");
    expect(markup).toContain("Reset Form");
    expect(markup).toContain("Property price");
    expect(markup).toContain("Main model");
    expect(markup).toContain("Price forecast");
    expect(markup).toContain("Property details");
    expect(markup).toContain("Estimated price");
    expect(markup).toContain("80% prediction range");
    expect(markup).toContain("What influences this price");
    expect(markup).toContain("Similar recent sales");
    expect(markup).toContain("Predict price");
    expect(markup).not.toContain("figma.com/api/mcp/asset");
  });

  it("renders Price Forecast result when ready matching Figma 1213:26014", () => {
    const markup = renderToStaticMarkup(
      React.createElement(PricePredictionClient, {
        initialTab: "price-forecast",
        initialForecastStatus: "ready",
      }),
    );

    expect(markup).toContain("Forecast scope");
    expect(markup).toContain("Price forecast");
    expect(markup).toContain("Forecast horizon");
    expect(markup).toContain("3 years");
    expect(markup).toContain("Run forecast");
    expect(markup).toContain("$598k");
    expect(markup).toContain("$671k");
    expect(markup).toContain("2029 forecast");
    expect(markup).toContain("80% range");
    expect(markup).toContain("2027");
    expect(markup).toContain("2028");
    expect(markup).toContain("2029");
    expect(markup).not.toContain("figma.com/api/mcp/asset");
  });
});
