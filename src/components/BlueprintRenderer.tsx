import React from 'react';
import { Globe, Router, Server, Wifi, Laptop, Network, Radio } from 'lucide-react';
import type { FloorPlan, NetworkMap, NetworkNode, NodeRole, ZoneType } from '../types';
import { LINK_MEDIUM_META } from '../utils/mapUtils';

interface BlueprintRendererProps {
  floorPlan?: FloorPlan;
  networkMap?: NetworkMap;
  selectedId?: string | null;
  showDeviceIp?: boolean;
  showLinkLabels?: boolean;
  onSelectNode?: (node: NetworkNode) => void;
  onSelectZone?: (zoneId: string) => void;
}

export const ZONE_STYLE: Record<ZoneType, { bg: string; border: string; tag: string }> = {
  'server-room': { bg: 'bg-slate-900/[0.04]', border: 'border-[#0F172A]', tag: 'NOC / MDF' },
  'idf-closet': { bg: 'bg-sky-500/[0.06]', border: 'border-[#0369A1]', tag: 'IDF' },
  office: { bg: 'bg-white/65', border: 'border-slate-400', tag: 'AREA' },
  corridor: { bg: 'bg-slate-200/40', border: 'border-slate-400 border-dashed', tag: 'CORRIDOR' },
  lobby: { bg: 'bg-white/50', border: 'border-slate-400', tag: 'LOBBY' },
};

export const ROLE_META: Record<
  NodeRole,
  { label: string; short: string; hex: string; borderClass: string; badgeClass: string }
> = {
  isp: {
    label: 'ISP',
    short: 'ISP',
    hex: '#B91C1C',
    borderClass: 'border-l-[3px] border-l-[#B91C1C]',
    badgeClass: 'bg-red-50 text-[#B91C1C] border-red-300',
  },
  mikrotik: {
    label: 'MikroTik',
    short: 'MK',
    hex: '#C2410C',
    borderClass: 'border-l-[3px] border-l-[#C2410C]',
    badgeClass: 'bg-orange-50 text-[#C2410C] border-orange-300',
  },
  router: {
    label: 'Router',
    short: 'RTR',
    hex: '#0369A1',
    borderClass: 'border-l-[3px] border-l-[#0369A1]',
    badgeClass: 'bg-sky-50 text-[#0369A1] border-sky-300',
  },
  switch: {
    label: 'Switch',
    short: 'SW',
    hex: '#047857',
    borderClass: 'border-l-[3px] border-l-[#047857]',
    badgeClass: 'bg-emerald-50 text-[#047857] border-emerald-300',
  },
  extender: {
    label: 'Extender',
    short: 'EXT',
    hex: '#0F766E',
    borderClass: 'border-l-[3px] border-l-[#0F766E]',
    badgeClass: 'bg-teal-50 text-[#0F766E] border-teal-300',
  },
  ap: {
    label: 'Access Point',
    short: 'AP',
    hex: '#4338CA',
    borderClass: 'border-l-[3px] border-l-[#4338CA]',
    badgeClass: 'bg-indigo-50 text-[#4338CA] border-indigo-300',
  },
  client: {
    label: 'Client / Device',
    short: 'CLI',
    hex: '#475569',
    borderClass: 'border-l-[3px] border-l-[#475569]',
    badgeClass: 'bg-slate-100 text-[#334155] border-slate-300',
  },
};

export function renderDeviceIcon(role: NodeRole) {
  const color = ROLE_META[role]?.hex ?? '#0F172A';
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (role) {
    case 'isp':
      return <Globe className={cls} style={{ color }} strokeWidth={1.85} />;
    case 'mikrotik':
      return <Server className={cls} style={{ color }} strokeWidth={1.85} />;
    case 'router':
      return <Router className={cls} style={{ color }} strokeWidth={1.85} />;
    case 'switch':
      return <Network className={cls} style={{ color }} strokeWidth={1.85} />;
    case 'extender':
      return <Radio className={cls} style={{ color }} strokeWidth={1.85} />;
    case 'ap':
      return <Wifi className={cls} style={{ color }} strokeWidth={1.85} />;
    case 'client':
    default:
      return <Laptop className={cls} style={{ color }} strokeWidth={1.85} />;
  }
}

export const STATUS_DOT: Record<NetworkNode['status'], string> = {
  online: 'bg-emerald-600',
  warning: 'bg-amber-500',
  offline: 'bg-red-600',
};

export const BlueprintRenderer: React.FC<BlueprintRendererProps> = ({
  floorPlan,
  networkMap,
  selectedId,
  showDeviceIp = true,
  showLinkLabels = true,
  onSelectNode,
  onSelectZone,
}) => {
  const nodeById = new Map(networkMap?.nodes.map((n) => [n.id, n]) ?? []);

  return (
    <div className="relative w-[1080px] h-[640px]">
      {/* Architectural Outer Boundary Frame */}
      {floorPlan && (
        <div
          className="absolute left-10 top-10 border border-slate-400 bg-white/40 pointer-events-none"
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
          </div>
        </div>
      )}

      {/* Floor Plan Zones */}
      {floorPlan?.zones.map((zone) => {
        const st = ZONE_STYLE[zone.zoneType];
        const isSelected = selectedId === zone.id;
        return (
          <button
            key={zone.id}
            type="button"
            data-canvas-interactive="true"
            onClick={() => onSelectZone?.(zone.id)}
            style={{
              left: zone.x,
              top: zone.y,
              width: zone.width,
              height: zone.height,
            }}
            className={`absolute text-left border ${st.bg} ${st.border} ${
              isSelected ? 'ring-1 ring-[#0369A1] border-[#0369A1]' : ''
            } p-2 transition-colors hover:bg-sky-50/40 cursor-pointer`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-mono font-semibold text-[#0F172A] bg-white/90 border border-slate-300 px-1 py-0.5 rounded-[2px]">
                {zone.code}
              </span>
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500">
                {st.tag}
              </span>
            </div>
            <div className="mt-1 text-[11px] font-medium text-slate-700 leading-tight truncate">
              {zone.name}
            </div>
          </button>
        );
      })}

      {/* Floor Plan Walls & Doors (Architectural CAD Layer) */}
      {floorPlan && (floorPlan.walls.length > 0 || floorPlan.doors.length > 0) && (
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
                  <line x1={door.x} y1={door.y} x2={door.x + w} y2={door.y} stroke="#F8FAFC" strokeWidth={5} />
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
                <line x1={door.x} y1={door.y} x2={door.x} y2={door.y + w} stroke="#F8FAFC" strokeWidth={5} />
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

      {/* Area Labels */}
      {floorPlan?.labels.map((lbl) => (
        <div
          key={lbl.id}
          style={{ left: lbl.x, top: lbl.y }}
          className="absolute pointer-events-none px-1.5 py-0.5 bg-white/85 border border-slate-300 rounded-[2px]"
        >
          <div className="text-[9.5px] font-mono font-semibold text-[#0F172A] leading-tight">
            {lbl.text}
          </div>
          {lbl.subtext && (
            <div className="text-[8.5px] font-mono text-slate-500 leading-tight">{lbl.subtext}</div>
          )}
        </div>
      ))}

      {/* Network Links (SVG Overlay) */}
      {networkMap && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
          {networkMap.links.map((link) => {
            const src = nodeById.get(link.sourceId);
            const tgt = nodeById.get(link.targetId);
            if (!src || !tgt) return null;

            const anchorY = showDeviceIp ? 26 : 15;
            const x1 = src.x + 70;
            const y1 = src.y + anchorY;
            const x2 = tgt.x + 70;
            const y2 = tgt.y + anchorY;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            const meta = LINK_MEDIUM_META[link.medium] ?? LINK_MEDIUM_META['lan-utp'];

            return (
              <g key={link.id}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={meta.color}
                  strokeWidth={link.medium === 'fiber' ? 2 : 1.5}
                  strokeDasharray={meta.dashed ? '5 3' : undefined}
                />
                {showLinkLabels && (
                  <>
                    <rect
                      x={midX - 30}
                      y={midY - 8}
                      width={60}
                      height={16}
                      fill="#FFFFFF"
                      stroke="#CBD5E1"
                      strokeWidth={1}
                    />
                    <text
                      x={midX}
                      y={midY + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#334155"
                    >
                      {link.label}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      )}

      {/* Network Nodes */}
      {networkMap?.nodes.map((node) => {
        const isSelected = selectedId === node.id;
        const roleMeta = ROLE_META[node.role] ?? ROLE_META.client;
        return (
          <button
            key={node.id}
            type="button"
            data-canvas-interactive="true"
            onClick={() => onSelectNode?.(node)}
            style={{ left: node.x, top: node.y }}
            className={`absolute w-[140px] bg-white border ${roleMeta.borderClass} rounded-[2px] px-2 py-1.5 text-left transition-colors cursor-pointer ${
              isSelected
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
              <div className="mt-1 pt-1 border-t border-slate-200 flex items-center justify-between text-[9.5px] font-mono text-slate-500 gap-1">
                <span className="truncate">{node.ip}</span>
                <span className="truncate">{node.vlan}</span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
};
