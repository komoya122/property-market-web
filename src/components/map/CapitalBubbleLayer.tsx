import React, { memo, useMemo } from "react";
import type { MapCapitalFeature } from "@/lib/geo/topojsonLoader";
import { NO_DATA_COLOR } from "@/lib/geo/choropleth";
import type { SuburbLeaderboardItem } from "@/types/market";

interface CapitalBubbleLayerProps {
  capitals: MapCapitalFeature[];
  suburbs: SuburbLeaderboardItem[];
  hoveredStateCode: string | null;
}

export const CapitalBubbleLayer = memo(function CapitalBubbleLayer({
  capitals,
  suburbs,
  hoveredStateCode,
}: CapitalBubbleLayerProps) {
  const salesByState = useMemo(() => {
    const totals = new Map<string, number>();
    for (const suburb of suburbs) {
      if (suburb.volume != null && Number.isFinite(suburb.volume) && suburb.volume > 0) {
        totals.set(suburb.state, (totals.get(suburb.state) ?? 0) + suburb.volume);
      }
    }
    return totals;
  }, [suburbs]);

  const maximumSales = Math.max(0, ...salesByState.values());

  return (
    <g aria-label="Capital city sales volume markers" pointerEvents="none">
      {capitals.map((capital) => {
        const volume = salesByState.get(capital.stateCode) ?? 0;
        const ratio = maximumSales > 0 ? Math.sqrt(volume / maximumSales) : 0;
        const radius = 4 + ratio * 7;
        const hovered = hoveredStateCode === capital.stateCode;

        return (
          <g
            key={capital.stateCode}
            transform={`translate(${capital.coordinates[0]} ${capital.coordinates[1]})`}
          >
            <circle
              r={radius}
              fill={volume > 0 ? "var(--color-primary-900)" : NO_DATA_COLOR}
              stroke="var(--color-bg)"
              strokeWidth={hovered ? 2.5 : 1.5}
              vectorEffect="non-scaling-stroke"
            />
            <title>{`${capital.name}: ${volume > 0 ? `${volume.toLocaleString("en-AU")} sales` : "no published sales"}`}</title>
          </g>
        );
      })}
    </g>
  );
});
