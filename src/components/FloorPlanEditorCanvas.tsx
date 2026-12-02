import React, { useState } from 'react';
import type {
  FloorDoor,
  FloorLabel,
  FloorPlan,
  FloorWall,
  FloorZone,
  SelectedFloorElement,
} from '../types';
import { useCanvasTransform } from './DotCanvasViewport';
import { ZONE_STYLE } from './BlueprintRenderer';
import { snapToGridValue } from '../utils/floorPlanUtils';

interface FloorPlanEditorCanvasProps {
  floorPlan: FloorPlan;
  snapEnabled: boolean;
  selected: SelectedFloorElement;
  onSelect: (el: SelectedFloorElement) => void;
  onUpdateZone: (id: string, patch: Partial<FloorZone>) => void;
  onUpdateWall: (id: string, patch: Partial<FloorWall>) => void;
  onUpdateDoor: (id: string, patch: Partial<FloorDoor>) => void;
  onUpdateLabel: (id: string, patch: Partial<FloorLabel>) => void;
}

export const FloorPlanEditorCanvas: React.FC<FloorPlanEditorCanvasProps> = ({
  floorPlan,
  snapEnabled,
  selected,
  onSelect,
  onUpdateZone,
  onUpdateWall,
  onUpdateDoor,
  onUpdateLabel,
}) => {
  const { zoom, gridPitchPx } = useCanvasTransform();
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);

  const snap = (v: number) => snapToGridValue(v, gridPitchPx, snapEnabled);

  const beginDrag = (
    e: React.PointerEvent,
    onMoveDelta: (dxWorld: number, dyWorld: number) => void
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;

    const handleMove = (moveEv: PointerEvent) => {
      const dx = (moveEv.clientX - startX) / zoom;
      const dy = (moveEv.clientY - startY) / zoom;
      onMoveDelta(dx, dy);
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  return (
    <div className="relative w-[1200px] h-[720px]">
      {/* Architectural Outer Boundary Frame */}
      <div
        className="absolute left-10 top-10 border border-slate-400 bg-white/35 pointer-events-none"
        style={{
          width: Math.max(480, floorPlan.widthMeters * 15),
          height: Math.max(320, floorPlan.heightMeters * 14),
        }}
      >
        <div className="absolute -top-5 left-0 text-[10px] font-mono text-slate-500 flex items-center gap-3">
          <span>{floorPlan.code}</span>
          <span>
            DIM: {floorPlan.widthMeters}m × {floorPlan.heightMeters}m
          </span>
          <span>SNAP: {snapEnabled ? `${gridPitchPx}px` : 'OFF'}</span>
        </div>
      </div>

      {/* 1. Ruangan / Zones (Move + Resize + Rename) */}
      {floorPlan.zones.map((zone) => {
        const st = ZONE_STYLE[zone.zoneType];
        const isSelected = selected?.kind === 'zone' && selected.id === zone.id;
        const isEditingName = inlineEditId === `zone:${zone.id}`;

        return (
          <div
            key={zone.id}
            data-canvas-interactive="true"
            onPointerDown={(e) => {
              onSelect({ kind: 'zone', id: zone.id });
              if (isEditingName) return;
              const origX = zone.x;
              const origY = zone.y;
              beginDrag(e, (dx, dy) => {
                onUpdateZone(zone.id, {
                  x: Math.max(0, snap(origX + dx)),
                  y: Math.max(0, snap(origY + dy)),
                });
              });
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setInlineEditId(`zone:${zone.id}`);
            }}
            style={{
              left: zone.x,
              top: zone.y,
              width: zone.width,
              height: zone.height,
            }}
            className={`absolute border ${st.bg} ${st.border} ${
              isSelected ? 'ring-1 ring-[#0369A1] border-[#0369A1] z-10' : 'z-0'
            } p-2 cursor-move transition-colors`}
          >
            <div className="flex items-center justify-between gap-1 pointer-events-none">
              <span className="text-[10px] font-mono font-semibold text-[#0F172A] bg-white/90 border border-slate-300 px-1 py-0.5 rounded-[2px]">
                {zone.code}
              </span>
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
                {st.tag}
              </span>
            </div>

            {isEditingName ? (
              <input
                autoFocus
                type="text"
                value={zone.name}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateZone(zone.id, { name: e.target.value })}
                onBlur={() => setInlineEditId(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') setInlineEditId(null);
                }}
                className="mt-1 w-full px-1 py-0.5 text-[11px] font-medium bg-white border border-[#0369A1] rounded-[2px] focus:outline-none"
              />
            ) : (
              <div className="mt-1 text-[11px] font-medium text-slate-800 leading-tight truncate">
                {zone.name}
              </div>
            )}

            <div className="absolute bottom-1 left-2 text-[9px] font-mono text-slate-400 pointer-events-none">
              {zone.width}×{zone.height}
            </div>

            {/* Resize Handles when selected */}
            {isSelected && (
              <>
                {/* Right edge resize */}
                <div
                  title="Resize width"
                  onPointerDown={(e) => {
                    const origW = zone.width;
                    beginDrag(e, (dx) => {
                      onUpdateZone(zone.id, {
                        width: Math.max(60, snap(origW + dx)),
                      });
                    });
                  }}
                  className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-5 bg-white border border-[#0369A1] cursor-ew-resize"
                />
                {/* Bottom edge resize */}
                <div
                  title="Resize height"
                  onPointerDown={(e) => {
                    const origH = zone.height;
                    beginDrag(e, (_dx, dy) => {
                      onUpdateZone(zone.id, {
                        height: Math.max(40, snap(origH + dy)),
                      });
                    });
                  }}
                  className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-2.5 bg-white border border-[#0369A1] cursor-ns-resize"
                />
                {/* Corner SE resize */}
                <div
                  title="Resize width & height"
                  onPointerDown={(e) => {
                    const origW = zone.width;
                    const origH = zone.height;
                    beginDrag(e, (dx, dy) => {
                      onUpdateZone(zone.id, {
                        width: Math.max(60, snap(origW + dx)),
                        height: Math.max(40, snap(origH + dy)),
                      });
                    });
                  }}
                  className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-[#0369A1] border border-white cursor-nwse-resize"
                />
              </>
            )}
          </div>
        );
      })}

      {/* 2. Dinding/Sekat & Pintu SVG Layer */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible">
        {floorPlan.walls.map((wall) => {
          const isSelected = selected?.kind === 'wall' && selected.id === wall.id;
          return (
            <g key={wall.id} className="pointer-events-auto">
              {/* Wide hit area */}
              <line
                data-canvas-interactive="true"
                x1={wall.x1}
                y1={wall.y1}
                x2={wall.x2}
                y2={wall.y2}
                stroke="transparent"
                strokeWidth={14}
                className="cursor-move"
                onPointerDown={(e) => {
                  onSelect({ kind: 'wall', id: wall.id });
                  const orig = { x1: wall.x1, y1: wall.y1, x2: wall.x2, y2: wall.y2 };
                  beginDrag(e, (dx, dy) => {
                    const sdx = snap(orig.x1 + dx) - orig.x1;
                    const sdy = snap(orig.y1 + dy) - orig.y1;
                    onUpdateWall(wall.id, {
                      x1: Math.max(0, orig.x1 + sdx),
                      y1: Math.max(0, orig.y1 + sdy),
                      x2: Math.max(0, orig.x2 + sdx),
                      y2: Math.max(0, orig.y2 + sdy),
                    });
                  });
                }}
              />
              {/* Visible structural wall */}
              <line
                x1={wall.x1}
                y1={wall.y1}
                x2={wall.x2}
                y2={wall.y2}
                stroke={isSelected ? '#0369A1' : wall.wallType === 'concrete' ? '#0F172A' : '#475569'}
                strokeWidth={wall.thickness}
                strokeLinecap="square"
                className="pointer-events-none"
              />
              {/* Endpoint handles when selected */}
              {isSelected && (
                <>
                  <rect
                    data-canvas-interactive="true"
                    x={wall.x1 - 5}
                    y={wall.y1 - 5}
                    width={10}
                    height={10}
                    fill="#FFFFFF"
                    stroke="#0369A1"
                    strokeWidth={1.5}
                    className="cursor-crosshair"
                    onPointerDown={(e) => {
                      const origX = wall.x1;
                      const origY = wall.y1;
                      beginDrag(e, (dx, dy) => {
                        onUpdateWall(wall.id, {
                          x1: Math.max(0, snap(origX + dx)),
                          y1: Math.max(0, snap(origY + dy)),
                        });
                      });
                    }}
                  />
                  <rect
                    data-canvas-interactive="true"
                    x={wall.x2 - 5}
                    y={wall.y2 - 5}
                    width={10}
                    height={10}
                    fill="#FFFFFF"
                    stroke="#0369A1"
                    strokeWidth={1.5}
                    className="cursor-crosshair"
                    onPointerDown={(e) => {
                      const origX = wall.x2;
                      const origY = wall.y2;
                      beginDrag(e, (dx, dy) => {
                        onUpdateWall(wall.id, {
                          x2: Math.max(0, snap(origX + dx)),
                          y2: Math.max(0, snap(origY + dy)),
                        });
                      });
                    }}
                  />
                </>
              )}
            </g>
          );
        })}

        {/* Doors */}
        {floorPlan.doors.map((door) => {
          const isSelected = selected?.kind === 'door' && selected.id === door.id;
          const w = door.width;
          const isHoriz = door.orientation === 'horizontal';
          const arcY = door.swing === 'in' ? door.y - w : door.y + w;
          const arcX = door.swing === 'in' ? door.x - w : door.x + w;

          return (
            <g
              key={door.id}
              data-canvas-interactive="true"
              className="pointer-events-auto cursor-move"
              onPointerDown={(e) => {
                onSelect({ kind: 'door', id: door.id });
                const origX = door.x;
                const origY = door.y;
                beginDrag(e, (dx, dy) => {
                  onUpdateDoor(door.id, {
                    x: Math.max(0, snap(origX + dx)),
                    y: Math.max(0, snap(origY + dy)),
                  });
                });
              }}
            >
              {/* Transparent hit target */}
              <rect
                x={isHoriz ? door.x - 4 : door.x - 12}
                y={isHoriz ? door.y - 12 : door.y - 4}
                width={isHoriz ? w + 8 : 24}
                height={isHoriz ? 24 : w + 8}
                fill={isSelected ? 'rgba(3, 105, 161, 0.08)' : 'transparent'}
                stroke={isSelected ? '#0369A1' : 'none'}
                strokeWidth={1}
                strokeDasharray="2 2"
              />
              {isHoriz ? (
                <>
                  <line x1={door.x} y1={door.y} x2={door.x + w} y2={door.y} stroke="#F7F9FB" strokeWidth={6} />
                  <line x1={door.x} y1={door.y} x2={door.x} y2={arcY} stroke="#0369A1" strokeWidth={2} />
                  <path
                    d={`M ${door.x} ${arcY} A ${w} ${w} 0 0 ${door.swing === 'in' ? 1 : 0} ${door.x + w} ${door.y}`}
                    fill="none"
                    stroke="#0369A1"
                    strokeWidth={1.2}
                    strokeDasharray="3 2"
                  />
                </>
              ) : (
                <>
                  <line x1={door.x} y1={door.y} x2={door.x} y2={door.y + w} stroke="#F7F9FB" strokeWidth={6} />
                  <line x1={door.x} y1={door.y} x2={arcX} y2={door.y} stroke="#0369A1" strokeWidth={2} />
                  <path
                    d={`M ${arcX} ${door.y} A ${w} ${w} 0 0 ${door.swing === 'in' ? 0 : 1} ${door.x} ${door.y + w}`}
                    fill="none"
                    stroke="#0369A1"
                    strokeWidth={1.2}
                    strokeDasharray="3 2"
                  />
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* 3. Label Area */}
      {floorPlan.labels.map((lbl) => {
        const isSelected = selected?.kind === 'label' && selected.id === lbl.id;
        const isEditing = inlineEditId === `label:${lbl.id}`;
        return (
          <div
            key={lbl.id}
            data-canvas-interactive="true"
            onPointerDown={(e) => {
              onSelect({ kind: 'label', id: lbl.id });
              if (isEditing) return;
              const origX = lbl.x;
              const origY = lbl.y;
              beginDrag(e, (dx, dy) => {
                onUpdateLabel(lbl.id, {
                  x: Math.max(0, snap(origX + dx)),
                  y: Math.max(0, snap(origY + dy)),
                });
              });
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setInlineEditId(`label:${lbl.id}`);
            }}
            style={{ left: lbl.x, top: lbl.y }}
            className={`absolute z-30 px-2 py-1 bg-white/95 border rounded-[2px] cursor-move ${
              isSelected ? 'border-[#0369A1] ring-1 ring-[#0369A1]' : 'border-slate-400'
            }`}
          >
            {isEditing ? (
              <input
                autoFocus
                type="text"
                value={lbl.text}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => onUpdateLabel(lbl.id, { text: e.target.value })}
                onBlur={() => setInlineEditId(null)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') setInlineEditId(null);
                }}
                className="text-[10px] font-mono font-semibold text-[#0F172A] border border-[#0369A1] px-1 bg-white focus:outline-none"
              />
            ) : (
              <>
                <div className="text-[10px] font-mono font-semibold text-[#0F172A] leading-tight whitespace-nowrap">
                  {lbl.text}
                </div>
                {lbl.subtext && (
                  <div className="text-[8.5px] font-mono text-slate-500 leading-tight whitespace-nowrap">
                    {lbl.subtext}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
