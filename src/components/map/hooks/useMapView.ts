"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import {
  INITIAL_VIEW,
  MAP_VIEWBOX,
  STATE_ZOOM_CONFIG,
  VIEW_CENTER,
} from "../constants/mapConstants";
import type { MapStateCode, TooltipPosition, ViewTransform } from "../types/mapTypes";
import type { AustraliaState } from "@/types/market";

interface UseMapViewOptions {
  selectedState: AustraliaState;
  selectedSuburb: { id: string } | null;
  resetToken: number;
  mapData: { states: { id: string; bounds: [[number, number], [number, number]] }[] } | null;
  isDrawerOpen: boolean;
  panelViewMode?: "state" | "trend";
  canvasRef?: React.RefObject<HTMLDivElement | null>;
}

interface UseMapViewResult {
  view: ViewTransform;
  isDragging: boolean;
  isZoomAnimating: boolean;
  hoveredFeature: TooltipPosition | null;
  setHoveredFeature: React.Dispatch<React.SetStateAction<TooltipPosition | null>>;
  svgRef: React.RefObject<SVGSVGElement | null>;
  didDragRef: React.RefObject<boolean>;
  handleZoom: (factor: number) => void;
  handleZoomRef: React.RefObject<(factor: number) => void>;
  animateView: (nextView: ViewTransform) => void;
  zoomToSuburb: (feature: MapSuburbFeature, drawerOpen?: boolean) => void;
  resetView: () => void;
  handlePointerDown: (event: React.PointerEvent<SVGSVGElement>) => void;
  handlePointerMove: (event: React.PointerEvent<SVGSVGElement>, canvasRef: React.RefObject<HTMLDivElement | null>) => void;
  handlePointerUp: (event: React.PointerEvent<SVGSVGElement>) => void;
}

export function useMapView({
  selectedState,
  selectedSuburb,
  resetToken,
  mapData,
  isDrawerOpen,
  panelViewMode = "state",
  canvasRef,
}: UseMapViewOptions): UseMapViewResult {
  const [view, setView] = useState<ViewTransform>(INITIAL_VIEW);
  const [isDragging, setIsDragging] = useState(false);
  const [isZoomAnimating, setIsZoomAnimating] = useState(false);
  const [hoveredFeature, setHoveredFeature] = useState<TooltipPosition | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    viewX: number;
    viewY: number;
    moved: boolean;
  } | null>(null);
  const didDragRef = useRef(false);
  const frameRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPanRef = useRef<{ x: number; y: number } | null>(null);
  const handleZoomRef = useRef<(factor: number) => void>(() => {});

  // Cleanup animation frame and timer on unmount
  useEffect(() => {
    return () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      if (transitionTimerRef.current != null) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const animateView = useCallback((nextView: ViewTransform) => {
    setIsZoomAnimating(true);
    setView(nextView);
    if (transitionTimerRef.current != null) clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = setTimeout(() => setIsZoomAnimating(false), 320);
  }, []);

  const zoomTo = useCallback(
    (center: [number, number], scale = 3.2) => {
      const nextScale = Math.min(1024, Math.max(1, scale));
      animateView({
        scale: nextScale,
        x: VIEW_CENTER.x - center[0] * nextScale,
        y: VIEW_CENTER.y - center[1] * nextScale,
      });
    },
    [animateView],
  );

  const zoomToBounds = useCallback(
    (bounds: [[number, number], [number, number]]) => {
      const [[minX, minY], [maxX, maxY]] = bounds;
      const width = Math.max(1, maxX - minX);
      const height = Math.max(1, maxY - minY);
      const scale = Math.min(
        1024,
        Math.min(
          (MAP_VIEWBOX.width - 80) / width,
          (MAP_VIEWBOX.height - 80) / height,
        ),
      );
      zoomTo([(minX + maxX) / 2, (minY + maxY) / 2], scale);
    },
    [zoomTo],
  );

  const zoomToSuburb = useCallback(
    (feature: MapSuburbFeature, drawerOpen?: boolean) => {
      const isDrawerActive = drawerOpen !== undefined ? drawerOpen : isDrawerOpen;
      const [[minX, minY], [maxX, maxY]] = feature.bounds;
      const width = Math.max(0.01, maxX - minX);
      const height = Math.max(0.01, maxY - minY);
      const maxDim = Math.max(width, height);
      const targetPixelSize = isDrawerActive ? 180 : 230;
      const calculatedScale = targetPixelSize / maxDim;
      const targetScale = Math.min(650, Math.max(3.5, calculatedScale));
      const targetCenterX = isDrawerActive ? 260 : VIEW_CENTER.x;
      animateView({
        scale: targetScale,
        x: targetCenterX - feature.centroid[0] * targetScale,
        y: VIEW_CENTER.y - feature.centroid[1] * targetScale,
      });
    },
    [animateView, isDrawerOpen],
  );

  const resetView = useCallback(() => {
    animateView(INITIAL_VIEW);
    setIsDragging(false);
  }, [animateView]);

  // Zoom/pan to state when selectedState changes
  useEffect(() => {
    if (selectedState === "All Australia") {
      resetView();
      return;
    }
    if (selectedSuburb) return;

    const customZoom = STATE_ZOOM_CONFIG[selectedState as MapStateCode];
    if (customZoom) {
      zoomTo(customZoom.center, customZoom.scale);
      return;
    }

    const feature = mapData?.states.find((state) => state.id === selectedState);
    if (feature) zoomToBounds(feature.bounds);
  }, [mapData, resetToken, resetView, selectedState, selectedSuburb, zoomTo, zoomToBounds]);

  // Attach wheel event listener on the map container/SVG and re-attach when returning from Trend view
  useEffect(() => {
    if (panelViewMode === "trend") return;
    const targetEl = canvasRef?.current ?? svgRef.current;
    if (!targetEl) return;
    const onWheel = (event: Event) => {
      const wheelEvent = event as WheelEvent;
      wheelEvent.preventDefault();
      wheelEvent.stopPropagation();
      handleZoomRef.current(wheelEvent.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    targetEl.addEventListener("wheel", onWheel, { passive: false });
    return () => targetEl.removeEventListener("wheel", onWheel);
  }, [mapData, panelViewMode, canvasRef]);

  const handleZoom = (factor: number) => {
    const previous = view;
    const scale = Math.min(1024, Math.max(1, previous.scale * factor));
    const ratio = scale / previous.scale;
    animateView({
      scale,
      x: VIEW_CENTER.x - (VIEW_CENTER.x - previous.x) * ratio,
      y: VIEW_CENTER.y - (VIEW_CENTER.y - previous.y) * ratio,
    });
  };
  handleZoomRef.current = handleZoom;

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    setIsDragging(false);
    setIsZoomAnimating(false);
    dragRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      viewX: view.x,
      viewY: view.y,
      moved: false,
    };
    didDragRef.current = false;
  };

  const handlePointerMove = (
    event: React.PointerEvent<SVGSVGElement>,
    canvasRef: React.RefObject<HTMLDivElement | null>,
  ) => {
    const drag = dragRef.current;
    if (drag?.pointerId === event.pointerId) {
      const rect = event.currentTarget.getBoundingClientRect();
      const dx = ((event.clientX - drag.clientX) / rect.width) * 880;
      const dy = ((event.clientY - drag.clientY) / rect.height) * 700;
      const screenDist = Math.hypot(
        event.clientX - drag.clientX,
        event.clientY - drag.clientY,
      );
      if (screenDist > 6) {
        drag.moved = true;
        didDragRef.current = true;
        setIsDragging(true);
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }
      if (drag.moved) {
        pendingPanRef.current = { x: drag.viewX + dx, y: drag.viewY + dy };
        if (frameRef.current == null) {
          frameRef.current = requestAnimationFrame(() => {
            if (pendingPanRef.current) {
              setView((previous) => ({ ...previous, ...pendingPanRef.current }));
            }
            frameRef.current = null;
          });
        }
      }
      return;
    }

    const target = event.target as Element;
    const path = target.closest<SVGElement>("[data-sal-id]");
    const id = path?.dataset.salId;
    if (!id || !canvasRef.current) {
      setHoveredFeature(null);
      return;
    }
    const rect = canvasRef.current.getBoundingClientRect();
    setHoveredFeature((previous) => {
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (
        previous?.id === id &&
        Math.abs(previous.x - x) < 3 &&
        Math.abs(previous.y - y) < 3
      ) {
        return previous;
      }
      return { id, x, y };
    });
  };

  const handlePointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  return {
    view,
    isDragging,
    isZoomAnimating,
    hoveredFeature,
    setHoveredFeature,
    svgRef,
    didDragRef,
    handleZoom,
    handleZoomRef,
    animateView,
    zoomToSuburb,
    resetView,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
