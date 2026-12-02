import React from 'react';
import type {
  FloorPlan,
  NetworkMap,
  SelectedMapElement,
} from '../types';
import { useCanvasTransform } from './DotCanvasViewport';
import {
  ZONE_STYLE,
  ROLE_META,
  STATUS_DOT,
  renderDeviceIcon,
} from './BlueprintRenderer';
import { LINK_MEDIUM_META } from '../utils/mapUtils';
import { snapToGridValue } from '../utils/floorPlanUtils';

interface NetworkMapEditorCanvasProps {
  floorPlan?: FloorPlan | null;
  networkMap: NetworkMap;
  showFloorPlan?: boolean;
  showDeviceIp?: boolean;
  showLinkLabels?: boolean;
  snapEnabled: boolean;
  connectMode: boolean;
  pendingSourceId: string | null;
  selected: SelectedMapElement;
  onSelect: (el: SelectedMapElement) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
  onNodeClickInConnectMode: (id: string) => void;
}

export const NetworkMapEditorCanvas: React.FC<NetworkMapEditorCanvasProps> = ({
  floorPlan,
  networkMap,
  showFloorPlan = true,
  showDeviceIp = true,
  showLinkLabels = true,
  snapEnabled,
  connectMode,
  pendingSourceId,
  selected,
  onSelect,
  onMoveNode,
  onNodeClickInConnectMode,
}) => {
  const { zoom, gridPitchPx } = useCanvasTransform();
  const snap = (v: number) => snapToGridValue(v, gridPitchPx, snapEnabled);
  const nodeById = new Map(networkMap.nodes.map((n) => [n.id, n]));

  const beginNodeDrag = (
    e: React.PointerEvent,
    nodeId: string,
    origX: number,
    origY: number
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;

    const handleMove = (moveEv: PointerEvent) => {
      const dx = (moveEv.clientX - startX) / zoom;
      const dy = (moveEv.clientY - startY) / zoom;
      onMoveNode(nodeId, Math.max(0, snap(origX + dx)), Math.max(0, snap(origY + dy)));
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
      {/* Background Floor Plan Layer (Non-interactive basemap) */}
      {showFloorPlan && floorPlan && (
        <>
          <div
            className="absolute left-10 top-10 border border-slate-400 bg-white/35 pointer-events-none"
            style={{
              width: Math.max(480, floorPlan.widthMeters * 15),
              height: Math.max(320, floorPlan.heightMeters * 14),
            }}
          >
            <div className="absolute -top-5 left-0 text-[10px] font-mono text-slate-500 flex items-center gap-3">
              <span>BASEMAP: {floorPlan.code}</span>
              <span>
                {floorPlan.widthMeters}m × {floorPlan.heightMeters}m
              </span>
            </div>
          </div>

          {floorPlan.zones.map((zone) => {
            const st = ZONE_STYLE[zone.zoneType];
            return (
              <div
                key={zone.id}
                style={{
                  left: zone.x,
                  top: zone.y,
                  width: zone.width,
                  height: zone.height,
                }}
                className={`absolute border ${st.bg} ${st.border} p-2 pointer-events-none`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono font-semibold text-[#0F172A] bg-white/85 border border-slate-300 px-1 py-0.5 rounded-[2px]">
                    {zone.code}
                  </span>
                  <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
                    {st.tag}
                  </span>
                </div>
                <div className="mt-1 text-[11px] font-medium text-slate-600 leading-tight truncate">
                  {zone.name}
                </div>
              </div>
            );
          })}

          {(floorPlan.walls.length > 0 || floorPlan.doors.length > 0) && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {floorPlan.walls.map((wall) => (
                <line
                  key={wall.id}
                  x1={wall.x1}
                  y1={wall.y1}
                  x2={wall.x2}
                  y2={wall.y2}
                  stroke={wall.wallType === 'concrete' ? '#0F172A' : '#475569'}
                  strokeWidth={wall.thickness}
                  strokeLinecap="square"
                />
              ))}
              {floorPlan.doors.map((door) => {
                const w = door.width;
                if (door.orientation === 'horizontal') {
                  const arcY = door.swing === 'in' ? door.y - w : door.y + w;
                  const sweep = door.swing === 'in' ? 1 : 0;
                  return (
                    <g key={door.id}>
                      <line x1={door.x} y1={door.y} x2={door.x + w} y2={door.y} stroke="#F7F9FB" strokeWidth={5} />
                      <line x1={door.x} y1={door.y} x2={door.x} y2={arcY} stroke="#0369A1" strokeWidth={1.5} />
                      <path
                        d={`M ${door.x} ${arcY} A ${w} ${w} 0 0 ${sweep} ${door.x + w} ${door.y}`}
                        fill="none"
                        stroke="#0369A1"
                        strokeWidth={1}
                        strokeDasharray="3 2"
                      />
                    </g>
                  );
                }
                const arcX = door.swing === 'in' ? door.x - w : door.x + w;
                const sweep = door.swing === 'in' ? 0 : 1;
                return (
                  <g key={door.id}>
                    <line x1={door.x} y1={door.y} x2={door.x} y2={door.y + w} stroke="#F7F9FB" strokeWidth={5} />
                    <line x1={door.x} y1={door.y} x2={arcX} y2={door.y} stroke="#0369A1" strokeWidth={1.5} />
                    <path
                      d={`M ${arcX} ${door.y} A ${w} ${w} 0 0 ${sweep} ${door.x} ${door.y + w}`}
                      fill="none"
                      stroke="#0369A1"
                      strokeWidth={1}
                      strokeDasharray="3 2"
                    />
                  </g>
                );
              })}
            </svg>
          )}

          {floorPlan.labels.map((lbl) => (
            <div
              key={lbl.id}
              style={{ left: lbl.x, top: lbl.y }}
              className="absolute pointer-events-none px-1.5 py-0.5 bg-white/80 border border-slate-300 rounded-[2px]"
            >
              <div className="text-[9.5px] font-mono font-semibold text-[#0F172A] leading-tight">
                {lbl.text}
              </div>
              {lbl.subtext && (
                <div className="text-[8.5px] font-mono text-slate-500 leading-tight">
                  {lbl.subtext}
                </div>
              )}
            </div>
          ))}
        </>
      )}

      {/* Connection Lines Layer */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible">
        {networkMap.links.map((link) => {
          const src = nodeById.get(link.sourceId);
          const tgt = nodeById.get(link.targetId);
          if (!src || !tgt) return null;

          const anchorY = showDeviceIp ? 31 : 15;
          const x1 = src.x + 70;
          const y1 = src.y + anchorY;
          const x2 = tgt.x + 70;
          const y2 = tgt.y + anchorY;
          const midX = (x1 + x2) / 2;
          const midY = (y1 + y2) / 2;
          const meta = LINK_MEDIUM_META[link.medium] ?? LINK_MEDIUM_META['lan-utp'];
          const isSelected = selected?.kind === 'link' && selected.id === link.id;

          return (
            <g key={link.id} className="pointer-events-auto">
              {/* Wide hit area for easy line selection */}
              <line
                data-canvas-interactive="true"
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="transparent"
                strokeWidth={14}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect({ kind: 'link', id: link.id });
                }}
              />
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isSelected ? '#DC2626' : meta.color}
                strokeWidth={isSelected ? 3 : link.medium === 'fiber' ? 2.2 : 1.75}
                strokeDasharray={meta.dashed ? '5 3' : undefined}
                className="pointer-events-none"
              />
              {showLinkLabels && (
                <g
                  data-canvas-interactive="true"
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect({ kind: 'link', id: link.id });
                  }}
                >
                  <rect
                    x={midX - 34}
                    y={midY - 9}
                    width={68}
                    height={18}
                    fill={isSelected ? '#FEF2F2' : '#FFFFFF'}
                    stroke={isSelected ? '#DC2626' : '#CBD5E1'}
                    strokeWidth={1}
                  />
                  <text
                    x={midX}
                    y={midY + 3}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isSelected ? '#991B1B' : '#334155'}
                  >
                    {link.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Network Devices Layer */}
      {networkMap.nodes.map((node) => {
        const isSelected = selected?.kind === 'node' && selected.id === node.id;
        const isPendingSource = connectMode && pendingSourceId === node.id;
        const roleMeta = ROLE_META[node.role] ?? ROLE_META.client;

        return (
          <div
            key={node.id}
            data-canvas-interactive="true"
            onPointerDown={(e) => {
              if (connectMode) {
                e.stopPropagation();
                onNodeClickInConnectMode(node.id);
                return;
              }
              onSelect({ kind: 'node', id: node.id });
              beginNodeDrag(e, node.id, node.x, node.y);
            }}
            style={{ left: node.x, top: node.y }}
            className={`absolute z-20 w-[140px] bg-white border ${roleMeta.borderClass} rounded-[2px] px-2 py-1.5 text-left transition-colors select-none ${
              connectMode ? 'cursor-crosshair' : 'cursor-move'
            } ${
              isPendingSource
                ? 'border-[#0369A1] ring-2 ring-[#0369A1]/40'
                : isSelected
                ? 'border-[#0369A1] ring-1 ring-[#0369A1]'
                : 'border-slate-400 hover:border-[#0F172A]'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1.5 min-w-0">
                {renderDeviceIcon(node.role)}
                <span className="text-[11px] font-mono font-semibold text-[#0F172A] truncate">
                  {node.label}
                </span>
              </span>
              <span className={`w-2 h-2 shrink-0 ${STATUS_DOT[node.status]}`} />
            </div>
            {showDeviceIp && (
              <>
                <div className="mt-1 pt-1 border-t border-slate-200 flex items-center justify-between text-[9.5px] font-mono text-slate-500 gap-1">
                  <span className="truncate">{node.ip}</span>
                  <span className={`text-[8.5px] px-1 border shrink-0 rounded-[2px] ${roleMeta.badgeClass}`}>
                    {roleMeta.short}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[8.5px] font-mono text-slate-400">
                  <span className="truncate">{node.vlan}</span>
                  {node.roomName && (
                    <span className="truncate text-[#0369A1] max-w-[70px]" title={node.roomName}>
                      {node.roomName.split('·')[0].trim()}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
};
