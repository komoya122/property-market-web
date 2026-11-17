import { useCallback, useEffect, useRef, useState } from "react";
import type { AustraliaState, SuburbLeaderboardItem } from "@/types/market";
import type { AustraliaMapData, MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import {
  INITIAL_VIEW,
  MAP_VIEWBOX,
  VIEW_CENTER,
  type MapStateCode,
  type TooltipPosition,
  type ViewTransform,
} from "./mapConstants";

const STATE_ZOOM_CONFIG: Partial<
  Record<
    MapStateCode,
    {
      scale: number;
      center: [number, number];
    }
  >
> = {
  ACT: {
    center: [652.2, 495.8],
    scale: 58,
  },
  TAS: {
    center: [604.0, 626.3],
    scale: 8.2,
  },
  VIC: {
    center: [593.8, 518.4],
    scale: 6.2,
  },
  NSW: {
    center: [598.0, 447.5],
    scale: 3.4,
  },
};

interface UseMapPanZoomProps {
  mapData: AustraliaMapData | null;
  selectedState: AustraliaState;
  selectedSuburb: SuburbLeaderboardItem | null;
  featuredSuburb: SuburbLeaderboardItem | null;
  featuredFeature: MapSuburbFeature | null;
  resetToken: number;
  isDrawerOpen: boolean;
}

export function useMapPanZoom({
  mapData,
  selectedState,
  selectedSuburb,
  featuredSuburb,
  featuredFeature,
  resetToken,
  isDrawerOpen,
}: UseMapPanZoomProps) {
  const [view, setView] = useState<ViewTransform>(INITIAL_VIEW);
  const [isDragging, setIsDragging] = useState(false);
  const [isZoomAnimating, setIsZoomAnimating] = useState(false);
  const [hoveredFeature, setHoveredFeature] = useState<TooltipPosition | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 786, height: 683 });

  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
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
  const lastClickedFromMapRef = useRef<string | null>(null);
  const lastAutoZoomedSuburbRef = useRef<string | null>(null);

  // ResizeObserver for responsive canvas sizing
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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      if (transitionTimerRef.current != null) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const animateView = useCallback((nextView: ViewTransform) => {
    setIsZoomAnimating(true);
    setView(nextView);
    if (transitionTimerRef.current != null) {
      clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = setTimeout(
      () => setIsZoomAnimating(false),
      320,
    );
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
    (feature: MapSuburbFeature) => {
      const [[minX, minY], [maxX, maxY]] = feature.bounds;
      const width = Math.max(0.01, maxX - minX);
      const height = Math.max(0.01, maxY - minY);
      const maxDim = Math.max(width, height);

      // Render suburb comfortably visible on screen (target ~180px with drawer, ~230px without)
      const targetPixelSize = isDrawerOpen ? 180 : 230;
      const calculatedScale = targetPixelSize / maxDim;

      // Generously zoom into small urban suburbs (up to scale 650) while keeping large outback suburbs in view
      const targetScale = Math.min(650, Math.max(3.5, calculatedScale));
      const targetCenterX = isDrawerOpen ? 260 : VIEW_CENTER.x;
      const targetCenterY = VIEW_CENTER.y;

      animateView({
        scale: targetScale,
        x: targetCenterX - feature.centroid[0] * targetScale,
        y: targetCenterY - feature.centroid[1] * targetScale,
      });
    },
    [animateView, isDrawerOpen],
  );

  const resetView = useCallback(() => {
    animateView(INITIAL_VIEW);
    setIsDragging(false);
  }, [animateView]);

  // State-specific initial zoom effect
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

  // Auto-zoom to suburb effect
  useEffect(() => {
    if (!featuredSuburb || !featuredFeature) {
      lastAutoZoomedSuburbRef.current = null;
      return;
    }

    if (lastClickedFromMapRef.current === featuredFeature.id) {
      lastClickedFromMapRef.current = null;
      lastAutoZoomedSuburbRef.current = featuredFeature.id;
      return;
    }

    if (lastAutoZoomedSuburbRef.current !== featuredFeature.id) {
      lastAutoZoomedSuburbRef.current = featuredFeature.id;
      zoomToSuburb(featuredFeature);
    }
  }, [featuredFeature, featuredSuburb, zoomToSuburb]);

  const handleZoom = (factor: number) => {
    lastAutoZoomedSuburbRef.current = null;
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

  // Mouse wheel listener
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      handleZoomRef.current(event.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });

    return () => svg.removeEventListener("wheel", onWheel);
  }, [mapData]);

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

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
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
        lastAutoZoomedSuburbRef.current = null;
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
              setView((previous) => ({
                ...previous,
                ...pendingPanRef.current,
              }));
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

  const notifyMapClicked = (featureId: string) => {
    lastClickedFromMapRef.current = featureId;
  };

  return {
    view,
    isDragging,
    isZoomAnimating,
    hoveredFeature,
    setHoveredFeature,
    canvasSize,
    svgRef,
    canvasRef,
    didDragRef,
    handleZoom,
    zoomTo,
    zoomToBounds,
    zoomToSuburb,
    resetView,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    notifyMapClicked,
  };
}
