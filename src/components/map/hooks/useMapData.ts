"use client";

import { useEffect, useRef, useState } from "react";
import {
  loadAustraliaTopoJson,
  type AustraliaMapData,
} from "@/lib/geo/topojsonLoader";

interface UseMapDataResult {
  mapData: AustraliaMapData | null;
  mapError: string | null;
  canvasSize: { width: number; height: number };
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export function useMapData(): UseMapDataResult {
  const [mapData, setMapData] = useState<AustraliaMapData | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 786, height: 683 });
  const canvasRef = useRef<HTMLDivElement>(null);

  // Load TopoJSON boundary data
  useEffect(() => {
    let active = true;
    loadAustraliaTopoJson()
      .then((data) => {
        if (active) setMapData(data);
      })
      .catch((error: unknown) => {
        console.error("Could not load TopoJSON suburb boundaries:", error);
        if (active) setMapError("Australia boundary data could not be loaded.");
      });

    return () => {
      active = false;
    };
  }, []);

  // Track canvas dimensions via ResizeObserver
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width > 0 && height > 0) setCanvasSize({ width, height });
    };

    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return { mapData, mapError, canvasSize, canvasRef };
}
