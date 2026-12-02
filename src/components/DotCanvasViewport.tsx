import React, { createContext, useContext, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Crosshair, Move } from 'lucide-react';

interface CanvasTransformState {
  zoom: number;
  pan: { x: number; y: number };
  gridPitchPx: number;
}

const CanvasTransformContext = createContext<CanvasTransformState>({
  zoom: 1,
  pan: { x: 0, y: 0 },
  gridPitchPx: 20,
});

export function useCanvasTransform(): CanvasTransformState {
  return useContext(CanvasTransformContext);
}

interface DotCanvasViewportProps {
  title: string;
  subtitle?: string;
  badge?: string;
  gridPitchPx?: number;
  showCoordinates?: boolean;
  minHeightClass?: string;
  toolbarExtra?: React.ReactNode;
  onCanvasBackgroundClick?: () => void;
  children: React.ReactNode;
}

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.15;

export const DotCanvasViewport: React.FC<DotCanvasViewportProps> = ({
  title,
  subtitle,
  badge,
  gridPitchPx = 20,
  showCoordinates = true,
  minHeightClass = 'h-full',
  toolbarExtra,
  onCanvasBackgroundClick,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [didPanMove, setDidPanMove] = useState(false);
  const [cursorWorld, setCursorWorld] = useState({ x: 0, y: 0 });

  const clampZoom = (val: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(val.toFixed(2))));

  const handleZoomIn = () => setZoom((z) => clampZoom(z + ZOOM_STEP));
  const handleZoomOut = () => setZoom((z) => clampZoom(z - ZOOM_STEP));
  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoom((z) => clampZoom(z + delta));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const isInteractiveElement = Boolean(target.closest('[data-canvas-interactive="true"]'));
    if (isInteractiveElement && e.button !== 1) return;

    setIsPanning(true);
    setDidPanMove(false);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const worldX = Math.round((e.clientX - rect.left - pan.x) / zoom);
      const worldY = Math.round((e.clientY - rect.top - pan.y) / zoom);
      setCursorWorld({ x: worldX, y: worldY });
    }

    if (isPanning) {
      const nextX = e.clientX - dragStart.x;
      const nextY = e.clientY - dragStart.y;
      if (Math.abs(nextX - pan.x) > 2 || Math.abs(nextY - pan.y) > 2) {
        setDidPanMove(true);
      }
      setPan({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPanning) {
      setIsPanning(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
      if (!didPanMove) {
        onCanvasBackgroundClick?.();
      }
    }
  };

  const scaledGridSize = Math.max(8, gridPitchPx * zoom);
  const dotRadius = zoom >= 1.2 ? 1.25 : 1;

  return (
    <CanvasTransformContext.Provider value={{ zoom, pan, gridPitchPx }}>
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`relative w-full ${minHeightClass} overflow-hidden border border-slate-300 select-none ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundColor: 'var(--canvas-bg)',
          backgroundImage: `radial-gradient(var(--canvas-dot) ${dotRadius}px, transparent ${dotRadius}px)`,
          backgroundSize: `${scaledGridSize}px ${scaledGridSize}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {/* Top-Left Architectural HUD */}
        <div
          data-canvas-interactive="true"
          className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 bg-white/95 border border-slate-300 px-3 py-1.5 rounded-[2px]"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#0369A1] inline-block" />
            <span className="text-[12px] font-semibold text-[#0F172A] tracking-tight">{title}</span>
          </div>
          {subtitle && (
            <span className="text-[11px] font-mono text-slate-500 border-l border-slate-300 pl-2">
              {subtitle}
            </span>
          )}
          {badge && (
            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-slate-100 border border-slate-300 text-slate-700 rounded-[2px]">
              {badge}
            </span>
          )}
        </div>

        {/* Top-Right Optional Toolbar */}
        {toolbarExtra && (
          <div
            data-canvas-interactive="true"
            className="absolute top-3 right-3 z-20 flex items-center gap-1.5"
          >
            {toolbarExtra}
          </div>
        )}

        {/* Transformed Drafting Plane */}
        <div
          className="absolute inset-0 origin-top-left pointer-events-none"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <div className="pointer-events-auto">{children}</div>
        </div>

        {/* Bottom-Left Coordinate & Scale Readout */}
        <div
          data-canvas-interactive="true"
          className="absolute bottom-3 left-3 z-20 flex items-center gap-3 bg-white/95 border border-slate-300 px-2.5 py-1 rounded-[2px] text-[11px] font-mono text-slate-600"
        >
          <span className="flex items-center gap-1 text-slate-500">
            <Move className="w-3 h-3" />
            DRAG CANVAS
          </span>
          <span className="border-l border-slate-300 pl-2.5">GRID: {gridPitchPx}px</span>
          {showCoordinates && (
            <span className="border-l border-slate-300 pl-2.5 flex items-center gap-1 tabular-nums text-[#0F172A]">
              <Crosshair className="w-3 h-3 text-[#0369A1]" />
              X:{cursorWorld.x} Y:{cursorWorld.y}
            </span>
          )}
        </div>

        {/* Bottom-Right Zoom Controls */}
        <div
          data-canvas-interactive="true"
          className="absolute bottom-3 right-3 z-20 flex items-center bg-white border border-slate-300 rounded-[2px] divide-x divide-slate-300"
          aria-label="Canvas Zoom Controls"
        >
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            title="Zoom Out"
            aria-label="Zoom Out"
            className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-2.5 py-1.5 text-[11px] font-mono font-semibold tabular-nums text-[#0F172A] min-w-[54px] text-center bg-slate-50">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            title="Zoom In"
            aria-label="Zoom In"
            className="p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            title="Reset Zoom (100%)"
            aria-label="Reset Zoom"
            className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>RESET</span>
          </button>
        </div>
      </div>
    </CanvasTransformContext.Provider>
  );
};
