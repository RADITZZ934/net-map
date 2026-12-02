import React, { useState } from 'react';
import { ArrowUpRight, PlusSquare, Layers, Network, Server, Activity } from 'lucide-react';
import type { FloorPlan, NetworkMap, NetworkNode, RouteId, StudioSettings } from '../types';
import { DotCanvasViewport } from '../components/DotCanvasViewport';
import { BlueprintRenderer } from '../components/BlueprintRenderer';
import { computeHierarchicalLayout } from '../utils/mapUtils';

interface DashboardPageProps {
  maps: NetworkMap[];
  floorPlans: FloorPlan[];
  settings: StudioSettings;
  onNavigate: (route: RouteId) => void;
  onOpenMap: (mapId: string) => void;
  onOpenFloorPlan: (fpId: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  maps,
  floorPlans,
  settings,
  onNavigate,
  onOpenMap,
  onOpenFloorPlan,
}) => {
  const featuredMap = maps[0];
  const featuredFloor =
    featuredMap?.importedFloorPlan ??
    floorPlans.find((fp) => fp.id === featuredMap?.floorPlanId) ??
    floorPlans[0];
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(
    featuredMap?.nodes[0] ?? null
  );
  const [previewWithFloor, setPreviewWithFloor] = useState<boolean>(true);

  const totalNodes = maps.reduce((acc, m) => acc + m.nodes.length, 0);
  const totalLinks = maps.reduce((acc, m) => acc + m.links.length, 0);
  const onlineNodes = maps.reduce(
    (acc, m) => acc + m.nodes.filter((n) => n.status === 'online').length,
    0
  );

  return (
    <div className="h-full flex flex-col gap-3 p-4 overflow-auto">
      {/* Quick Action Bar */}
      <div className="bg-white border border-slate-300 rounded-[2px] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[13px] font-semibold text-[#0F172A] tracking-tight">
            Ringkasan Studio & Akses Cepat
          </div>
          <div className="text-[11px] font-mono text-slate-500">
            Pantau jumlah denah, peta jaringan, perangkat terpasang, dan koneksi aktif.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('floor-create')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A] rounded-[2px] cursor-pointer"
          >
            <PlusSquare className="w-3.5 h-3.5 text-[#0369A1]" />
            <span>Create new Floor Plan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('map-create')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-mono bg-[#0F172A] hover:bg-[#0369A1] text-white rounded-[2px] cursor-pointer transition-colors"
          >
            <PlusSquare className="w-3.5 h-3.5" />
            <span>Create new Map</span>
          </button>
        </div>
      </div>

      {/* Top KPI Strip — crisp 1px grid, no decorative bloat */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-300 bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-300">
        <div className="p-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Floor Plans
            </div>
            <div className="text-xl font-mono font-semibold text-[#0F172A] tabular-nums mt-0.5">
              {floorPlans.length}
            </div>
          </div>
          <Layers className="w-4 h-4 text-[#0369A1]" />
        </div>

        <div className="p-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Network Maps
            </div>
            <div className="text-xl font-mono font-semibold text-[#0F172A] tabular-nums mt-0.5">
              {maps.length}
            </div>
          </div>
          <Network className="w-4 h-4 text-[#0369A1]" />
        </div>

        <div className="p-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Perangkat Terpasang
            </div>
            <div className="text-xl font-mono font-semibold text-[#0F172A] tabular-nums mt-0.5">
              {totalNodes}
              <span className="text-[11px] font-normal text-emerald-700 ml-1.5">
                ({onlineNodes} ONLINE)
              </span>
            </div>
          </div>
          <Server className="w-4 h-4 text-emerald-700" />
        </div>

        <div className="p-3 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Koneksi Aktif
            </div>
            <div className="text-xl font-mono font-semibold text-[#0F172A] tabular-nums mt-0.5">
              {totalLinks}
              <span className="text-[11px] font-normal text-slate-500 ml-1.5">LINKS</span>
            </div>
          </div>
          <Activity className="w-4 h-4 text-slate-700" />
        </div>
      </div>

      {/* Main Split: Live Dot Canvas Preview + Quick Registry */}
      <div className="flex-1 min-h-[430px] grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* Interactive Dot Canvas Viewport */}
        <div className="xl:col-span-8 min-h-[400px] flex flex-col">
          <DotCanvasViewport
            title={featuredMap ? `${featuredMap.code} — ${featuredMap.name}` : 'Kanvas Preview'}
            subtitle={previewWithFloor && featuredFloor ? `Base: ${featuredFloor.code}` : 'Topology Only'}
            badge="LIVE PREVIEW"
            gridPitchPx={settings.gridPitchPx}
            showCoordinates={settings.showCoordinates}
            toolbarExtra={
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewWithFloor((v) => !v)}
                  className="bg-white border border-slate-300 hover:border-[#0369A1] text-[#0F172A] px-2.5 py-1.5 text-[11px] font-mono rounded-[2px] cursor-pointer"
                >
                  {previewWithFloor ? 'Dengan Denah' : 'Tanpa Denah'}
                </button>
                {featuredMap && (
                  <button
                    type="button"
                    onClick={() => onOpenMap(featuredMap.id)}
                    className="flex items-center gap-1 bg-white border border-slate-300 hover:border-[#0369A1] text-[#0F172A] px-2.5 py-1.5 text-[11px] font-mono rounded-[2px] cursor-pointer"
                  >
                    <span>OPEN IN STUDIO</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#0369A1]" />
                  </button>
                )}
              </div>
            }
          >
            <BlueprintRenderer
              floorPlan={previewWithFloor ? featuredFloor : undefined}
              networkMap={
                featuredMap && !previewWithFloor
                  ? {
                      ...featuredMap,
                      nodes: computeHierarchicalLayout(
                        featuredMap.nodes,
                        featuredMap.links,
                        settings.gridPitchPx,
                        settings.snapToGrid
                      ),
                    }
                  : featuredMap
              }
              selectedId={selectedNode?.id}
              showDeviceIp={settings.showDeviceIpOnCanvas}
              showLinkLabels={settings.showLinkLabelsOnCanvas}
              onSelectNode={setSelectedNode}
            />
          </DotCanvasViewport>
        </div>

        {/* Right Column: Inspector + Quick Lists */}
        <div className="xl:col-span-4 flex flex-col gap-3">
          {/* Selected Node Spec */}
          <div className="bg-white border border-slate-300 rounded-[2px]">
            <div className="px-3 py-2 border-b border-slate-300 bg-slate-50 flex items-center justify-between">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A]">
                Node Telemetry Inspector
              </span>
              <span className="text-[10px] font-mono text-slate-500">CLICK NODE ON CANVAS</span>
            </div>
            {selectedNode ? (
              <div className="p-3 grid grid-cols-2 gap-y-2 gap-x-3 text-[12px]">
                <div>
                  <div className="text-[10px] font-mono text-slate-400">DEVICE ID</div>
                  <div className="font-mono font-semibold text-[#0F172A]">{selectedNode.label}</div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-400">ROLE</div>
                  <div className="font-mono text-slate-700">{selectedNode.role}</div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-400">MGMT IP</div>
                  <div className="font-mono text-[#0369A1]">{selectedNode.ip}</div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-slate-400">VLAN / POS</div>
                  <div className="font-mono text-slate-700">
                    {selectedNode.vlan} ({selectedNode.x}, {selectedNode.y})
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 text-[12px] text-slate-500 font-mono">
                Pilih perangkat pada kanvas untuk melihat detail port & koordinat.
              </div>
            )}
          </div>

          {/* Quick Jump: Recent Maps */}
          <div className="bg-white border border-slate-300 rounded-[2px] flex-1 flex flex-col">
            <div className="px-3 py-2 border-b border-slate-300 bg-slate-50 flex items-center justify-between">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A]">
                Recent Network Maps
              </span>
              <button
                type="button"
                onClick={() => onNavigate('map-create')}
                className="flex items-center gap-1 text-[11px] font-mono text-[#0369A1] hover:underline cursor-pointer"
              >
                <PlusSquare className="w-3 h-3" />
                <span>NEW</span>
              </button>
            </div>
            <div className="divide-y divide-slate-200">
              {maps.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMap(m.id)}
                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-[#0F172A] truncate">{m.name}</div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {m.code} · {m.nodes.length} nodes · {m.revision}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 border border-slate-300 bg-slate-50 text-slate-700 shrink-0">
                    {m.status}
                  </span>
                </button>
              ))}
            </div>

            <div className="px-3 py-2 border-y border-slate-300 bg-slate-50 flex items-center justify-between mt-auto">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A]">
                Floor Plan Basemaps
              </span>
              <button
                type="button"
                onClick={() => onNavigate('floor-create')}
                className="flex items-center gap-1 text-[11px] font-mono text-[#0369A1] hover:underline cursor-pointer"
              >
                <PlusSquare className="w-3 h-3" />
                <span>NEW</span>
              </button>
            </div>
            <div className="divide-y divide-slate-200">
              {floorPlans.map((fp) => (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => onOpenFloorPlan(fp.id)}
                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium text-[#0F172A] truncate">{fp.name}</div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {fp.code} · {fp.widthMeters}×{fp.heightMeters}m · {fp.zones.length} zona
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
