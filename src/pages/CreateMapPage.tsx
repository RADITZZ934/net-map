import React, { useRef, useState } from 'react';
import {
  Cable,
  Check,
  Magnet,
  Plus,
  Save,
  Trash2,
  Upload,
  MapPin,
} from 'lucide-react';
import type {
  FloorPlan,
  LinkMedium,
  NetworkLink,
  NetworkMap,
  NetworkNode,
  NodeRole,
  SelectedMapElement,
  StudioSettings,
} from '../types';
import { DotCanvasViewport } from '../components/DotCanvasViewport';
import { ROLE_META, renderDeviceIcon } from '../components/BlueprintRenderer';
import { NetworkMapEditorCanvas } from '../components/NetworkMapEditorCanvas';
import { parseImportedFloorPlanJson, snapToGridValue } from '../utils/floorPlanUtils';
import {
  attachRoomDetection,
  computeHierarchicalLayout,
  LINK_MEDIUM_META,
} from '../utils/mapUtils';

interface CreateMapPageProps {
  activeMap: NetworkMap | null;
  floorPlans: FloorPlan[];
  settings: StudioSettings;
  onSaveMap: (map: NetworkMap) => void;
}

const PALETTE_ROLES: NodeRole[] = [
  'isp',
  'mikrotik',
  'router',
  'switch',
  'extender',
  'ap',
  'client',
];

const DEFAULT_NODE_CONFIG: Record<NodeRole, { prefix: string; ip: string; vlan: string }> = {
  isp: { prefix: 'ISP', ip: '202.150.10.1', vlan: 'WAN-1' },
  mikrotik: { prefix: 'MK', ip: '10.10.0.1', vlan: 'VLAN 10' },
  router: { prefix: 'RTR', ip: '10.10.1.1', vlan: 'VLAN 10' },
  switch: { prefix: 'SW', ip: '10.10.10.2', vlan: 'VLAN 20' },
  extender: { prefix: 'EXT', ip: '10.10.20.15', vlan: 'SSID: EXT-NET' },
  ap: { prefix: 'AP', ip: '10.10.30.10', vlan: 'SSID: CORP-WIFI' },
  client: { prefix: 'DEV', ip: '10.10.30.101', vlan: 'VLAN 30' },
};

export const CreateMapPage: React.FC<CreateMapPageProps> = ({
  activeMap,
  floorPlans,
  settings,
  onSaveMap,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedFloorPositionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const defaultFloor = floorPlans[0] ?? null;

  const [draft, setDraft] = useState<NetworkMap>(() => {
    if (activeMap) {
      return {
        ...activeMap,
        nodes: activeMap.nodes.map((n) => ({ ...n })),
        links: activeMap.links.map((l) => ({ ...l })),
      };
    }
    return {
      id: `map-${Date.now()}`,
      code: `MAP-NEW-${String(Math.floor(10 + Math.random() * 89))}`,
      name: 'Peta Topologi Jaringan Baru',
      site: defaultFloor?.building ?? 'Jakarta HQ — Tower A',
      floorPlanId: defaultFloor?.id ?? '',
      floorPlanName: defaultFloor ? `${defaultFloor.code} (${defaultFloor.level})` : 'NONE',
      importedFloorPlan: null,
      revision: 'v0.1',
      status: 'draft',
      updatedBy: settings.technicianHandle,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      nodes: [],
      links: [],
    };
  });

  const [snapEnabled, setSnapEnabled] = useState<boolean>(settings.snapToGrid);
  const [showFloorPlan, setShowFloorPlan] = useState<boolean>(true);
  const [connectMode, setConnectMode] = useState(false);
  const [connectMedium, setConnectMedium] = useState<LinkMedium>('lan-utp');
  const [pendingSourceId, setPendingSourceId] = useState<string | null>(null);
  const [selected, setSelected] = useState<SelectedMapElement>(
    draft.nodes[0] ? { kind: 'node', id: draft.nodes[0].id } : null
  );
  const [importError, setImportError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const pitch = settings.gridPitchPx;
  const snap = (v: number) => snapToGridValue(v, pitch, snapEnabled);

  const activeFloorPlan: FloorPlan | null =
    draft.importedFloorPlan ??
    floorPlans.find((fp) => fp.id === draft.floorPlanId) ??
    null;

  const refreshNodesRoomDetection = (nodes: NetworkNode[], fp: FloorPlan | null) =>
    nodes.map((n) => attachRoomDetection(n, fp));

  const handleSelectFloorPlanId = (fpId: string) => {
    const fp = floorPlans.find((item) => item.id === fpId) ?? null;
    setDraft((prev) => ({
      ...prev,
      floorPlanId: fpId,
      floorPlanName: fp ? `${fp.code} (${fp.level})` : 'NONE',
      importedFloorPlan: null,
      nodes: refreshNodesRoomDetection(prev.nodes, fp),
    }));
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const importedFp = parseImportedFloorPlanJson(text);
      setDraft((prev) => ({
        ...prev,
        floorPlanId: importedFp.id,
        floorPlanName: `${importedFp.code} (JSON)`,
        importedFloorPlan: importedFp,
        site: importedFp.building || prev.site,
        nodes: refreshNodesRoomDetection(prev.nodes, importedFp),
      }));
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Gagal membaca file JSON denah.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddDevice = (role: NodeRole) => {
    const idx = draft.nodes.length + 1;
    const cfg = DEFAULT_NODE_CONFIG[role];
    const baseNode: NetworkNode = {
      id: `node-${Date.now()}-${idx}`,
      label: `${cfg.prefix}-0${idx}`,
      role,
      ip: cfg.ip,
      vlan: cfg.vlan,
      notes: '',
      x: snap(100 + ((idx * 40) % 360)),
      y: snap(100 + ((idx * 40) % 220)),
      status: 'online',
    };
    const withRoom = attachRoomDetection(baseNode, activeFloorPlan);
    setDraft((prev) => ({ ...prev, nodes: [...prev.nodes, withRoom] }));
    setSelected({ kind: 'node', id: withRoom.id });
    setConnectMode(false);
    setPendingSourceId(null);
  };

  const handleMoveNode = (id: string, x: number, y: number) => {
    setDraft((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) =>
        n.id === id ? attachRoomDetection({ ...n, x, y }, activeFloorPlan) : n
      ),
    }));
  };

  const handleUpdateNode = (id: string, patch: Partial<NetworkNode>) => {
    setDraft((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => {
        if (n.id !== id) return n;
        const next = { ...n, ...patch };
        return attachRoomDetection(next, activeFloorPlan);
      }),
    }));
  };

  const handleNodeClickInConnectMode = (nodeId: string) => {
    if (!pendingSourceId) {
      setPendingSourceId(nodeId);
      return;
    }
    if (pendingSourceId === nodeId) {
      setPendingSourceId(null);
      return;
    }

    const meta = LINK_MEDIUM_META[connectMedium];
    const newLink: NetworkLink = {
      id: `link-${Date.now()}`,
      sourceId: pendingSourceId,
      targetId: nodeId,
      medium: connectMedium,
      label: meta.defaultTag,
    };

    setDraft((prev) => ({ ...prev, links: [...prev.links, newLink] }));
    setPendingSourceId(null);
    setSelected({ kind: 'link', id: newLink.id });
  };

  const handleUpdateLink = (id: string, patch: Partial<NetworkLink>) => {
    setDraft((prev) => ({
      ...prev,
      links: prev.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const handleDeleteSelected = () => {
    if (!selected) return;
    if (selected.kind === 'node') {
      setDraft((prev) => ({
        ...prev,
        nodes: prev.nodes.filter((n) => n.id !== selected.id),
        links: prev.links.filter(
          (l) => l.sourceId !== selected.id && l.targetId !== selected.id
        ),
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        links: prev.links.filter((l) => l.id !== selected.id),
      }));
    }
    setSelected(null);
  };

  const handleSave = () => {
    const updated: NetworkMap = {
      ...draft,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      updatedBy: settings.technicianHandle,
    };
    setDraft(updated);
    onSaveMap(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleToggleFloorPlanView = (withFloor: boolean) => {
    if (withFloor === showFloorPlan) return;

    if (!withFloor) {
      // Snapshot floor-plan coordinates before arranging top-to-bottom hierarchy
      const snapshot = new Map<string, { x: number; y: number }>();
      for (const n of draft.nodes) {
        snapshot.set(n.id, { x: n.x, y: n.y });
      }
      savedFloorPositionsRef.current = snapshot;
      setDraft((prev) => ({
        ...prev,
        nodes: computeHierarchicalLayout(prev.nodes, prev.links, pitch, snapEnabled),
      }));
    } else {
      // Restore floor-plan coordinates where available
      const snapshot = savedFloorPositionsRef.current;
      setDraft((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => {
          const orig = snapshot.get(n.id);
          return orig
            ? attachRoomDetection({ ...n, x: orig.x, y: orig.y }, activeFloorPlan)
            : attachRoomDetection(n, activeFloorPlan);
        }),
      }));
    }
    setShowFloorPlan(withFloor);
  };

  const handleReapplyHierarchy = () => {
    setDraft((prev) => ({
      ...prev,
      nodes: computeHierarchicalLayout(prev.nodes, prev.links, pitch, snapEnabled),
    }));
  };

  const selectedNode =
    selected?.kind === 'node' ? draft.nodes.find((n) => n.id === selected.id) ?? null : null;
  const selectedLink =
    selected?.kind === 'link' ? draft.links.find((l) => l.id === selected.id) ?? null : null;

  return (
    <div className="h-full flex flex-col">
      {/* Studio Top Bar */}
      <div className="bg-white border-b border-slate-300 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={draft.code}
            onChange={(e) => setDraft({ ...draft, code: e.target.value })}
            aria-label="Map Code"
            className="w-28 px-2 py-1 text-[12px] font-mono font-semibold border border-slate-300 rounded-[2px] bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0369A1]"
          />
          <input
            type="text"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            aria-label="Map Name"
            className="w-56 px-2 py-1 text-[12.5px] font-medium border border-slate-300 rounded-[2px] bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0369A1]"
          />
          <select
            value={draft.importedFloorPlan ? '__imported__' : draft.floorPlanId}
            onChange={(e) => {
              if (e.target.value !== '__imported__') {
                handleSelectFloorPlanId(e.target.value);
              }
            }}
            aria-label="Floor Plan Basemap"
            className="px-2 py-1 text-[11.5px] font-mono border border-slate-300 rounded-[2px] bg-white focus:outline-none focus:border-[#0369A1]"
          >
            <option value="">Tanpa Denah</option>
            {draft.importedFloorPlan && (
              <option value="__imported__">
                [JSON] {draft.importedFloorPlan.code} — {draft.importedFloorPlan.name}
              </option>
            )}
            {floorPlans.map((fp) => (
              <option key={fp.id} value={fp.id}>
                {fp.code} — {fp.level}
              </option>
            ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJsonFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A] rounded-[2px] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#0369A1]" />
            <span>Import JSON</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Connect Line Mode & Medium */}
          <button
            type="button"
            onClick={() => {
              setConnectMode((m) => !m);
              setPendingSourceId(null);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border rounded-[2px] cursor-pointer ${
              connectMode
                ? 'border-[#0369A1] bg-[#0369A1] text-white'
                : 'border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A]'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span>Connect Line</span>
          </button>

          <select
            value={connectMedium}
            onChange={(e) => setConnectMedium(e.target.value as LinkMedium)}
            aria-label="Connection Medium"
            className="px-2 py-1 text-[11px] font-mono border border-slate-300 rounded-[2px] bg-white"
          >
            <option value="lan-utp">LAN / UTP</option>
            <option value="fiber">Fiber</option>
            <option value="wifi">WiFi / Wireless</option>
          </select>

          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            className={`flex items-center gap-1 px-2 py-1 text-[11px] font-mono border rounded-[2px] cursor-pointer ${
              snapEnabled
                ? 'border-[#0369A1] bg-[#0369A1]/10 text-[#0369A1]'
                : 'border-slate-300 bg-slate-50 text-slate-500'
            }`}
          >
            <Magnet className="w-3 h-3" />
            <span>SNAP</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono bg-[#0F172A] hover:bg-[#0369A1] text-white rounded-[2px] cursor-pointer transition-colors"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedNotice ? 'SAVED TO LIST' : 'Simpan Peta'}</span>
          </button>
        </div>
      </div>

      {/* Status / Error Banner */}
      {(importError || connectMode) && (
        <div
          className={`px-3 py-1.5 text-[11.5px] font-mono border-b flex items-center justify-between ${
            importError
              ? 'bg-red-50 border-red-300 text-red-800'
              : 'bg-sky-50 border-sky-300 text-[#0369A1]'
          }`}
        >
          <span>
            {importError
              ? `IMPORT ERROR: ${importError}`
              : pendingSourceId
              ? 'CONNECT LINE: Klik perangkat tujuan untuk membuat garis koneksi.'
              : 'CONNECT LINE AKTIF: Klik perangkat sumber, lalu klik perangkat tujuan.'}
          </span>
          {importError ? (
            <button
              type="button"
              onClick={() => setImportError(null)}
              className="underline cursor-pointer"
            >
              Tutup
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConnectMode(false);
                setPendingSourceId(null);
              }}
              className="underline cursor-pointer"
            >
              Selesai Connect
            </button>
          )}
        </div>
      )}

      {/* Main 3-Column Studio: Left Device Palette + Center Dot Canvas + Right Inspector */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Device Palette */}
        <aside className="w-44 shrink-0 bg-white border-r border-slate-300 p-2.5 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Palet Perangkat
            </div>
            <div className="space-y-1">
              {PALETTE_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleAddDevice(role)}
                  className={`w-full flex items-center justify-between gap-1.5 px-2 py-1.5 text-[11.5px] font-medium text-[#0F172A] bg-slate-50 hover:bg-sky-50 border border-slate-300 ${ROLE_META[role].borderClass} hover:border-[#0369A1] rounded-[2px] cursor-pointer transition-colors`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {renderDeviceIcon(role)}
                    <span className="truncate">{ROLE_META[role].label}</span>
                  </span>
                  <Plus className="w-3 h-3 text-[#0369A1] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Connection Legend */}
          <div className="pt-3 mt-3 border-t border-slate-200 space-y-1.5 text-[10px] font-mono text-slate-600">
            <div className="uppercase tracking-wider text-slate-400 font-semibold">
              Legenda Garis
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-0.5 bg-[#334155] inline-block" />
              <span>LAN / UTP</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-0.5 bg-[#0369A1] inline-block" />
              <span>Fiber</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 border-t-2 border-dashed border-[#0D9488] inline-block" />
              <span>WiFi / Wireless</span>
            </div>
          </div>
        </aside>

        {/* Center Dot Canvas */}
        <div className="flex-1 min-w-0 p-3">
          <DotCanvasViewport
            title={`MAP STUDIO — ${draft.code}`}
            subtitle={`${draft.nodes.length} perangkat · ${draft.links.length} koneksi`}
            badge={connectMode ? 'CONNECT LINE' : showFloorPlan ? 'DENGAN DENAH' : 'TANPA DENAH'}
            gridPitchPx={pitch}
            showCoordinates={settings.showCoordinates}
            toolbarExtra={
              <div className="flex items-center gap-1.5">
                {!showFloorPlan && (
                  <button
                    type="button"
                    onClick={handleReapplyHierarchy}
                    className="bg-white border border-slate-300 hover:border-[#0369A1] text-[#0F172A] px-2.5 py-1 text-[11px] font-mono rounded-[2px] cursor-pointer"
                  >
                    Susun Hierarki
                  </button>
                )}
                <div className="flex items-center bg-white border border-slate-300 rounded-[2px] divide-x divide-slate-300">
                  <button
                    type="button"
                    onClick={() => handleToggleFloorPlanView(true)}
                    className={`px-2.5 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                      showFloorPlan
                        ? 'bg-[#0369A1] text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Dengan Denah
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleFloorPlanView(false)}
                    className={`px-2.5 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                      !showFloorPlan
                        ? 'bg-[#0369A1] text-white font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Tanpa Denah
                  </button>
                </div>
              </div>
            }
            onCanvasBackgroundClick={() => {
              setSelected(null);
              setPendingSourceId(null);
            }}
          >
            <NetworkMapEditorCanvas
              floorPlan={activeFloorPlan}
              networkMap={draft}
              showFloorPlan={showFloorPlan}
              showDeviceIp={settings.showDeviceIpOnCanvas}
              showLinkLabels={settings.showLinkLabelsOnCanvas}
              snapEnabled={snapEnabled}
              connectMode={connectMode}
              pendingSourceId={pendingSourceId}
              selected={selected}
              onSelect={setSelected}
              onMoveNode={handleMoveNode}
              onNodeClickInConnectMode={handleNodeClickInConnectMode}
            />
          </DotCanvasViewport>
        </div>

        {/* Right Inspector Panel */}
        <aside className="w-72 shrink-0 bg-white border-l border-slate-300 p-3 flex flex-col gap-3 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A]">
              {selectedNode
                ? 'Inspektor Perangkat'
                : selectedLink
                ? 'Inspektor Koneksi'
                : 'Info Peta Jaringan'}
            </span>
            {selected && (
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-slate-100 border border-slate-300 rounded-[2px]">
                {selected.kind === 'node' ? ROLE_META[selectedNode?.role ?? 'client'].short : 'LINE'}
              </span>
            )}
          </div>

          {selectedNode && (
            <div className="space-y-2.5 text-[12px]">
              {/* Auto-detected room */}
              <div className="px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-[2px]">
                <div className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#0369A1]" />
                  <span>LOKASI RUANGAN (OTOMATIS)</span>
                </div>
                <div className="mt-0.5 text-[11.5px] font-mono font-semibold text-[#0F172A]">
                  {selectedNode.roomName ?? 'Di luar zona ruangan'}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  NAMA PERANGKAT
                </label>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) => handleUpdateNode(selectedNode.id, { label: e.target.value })}
                  className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">TIPE</label>
                  <select
                    value={selectedNode.role}
                    onChange={(e) =>
                      handleUpdateNode(selectedNode.id, { role: e.target.value as NodeRole })
                    }
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                  >
                    {PALETTE_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    STATUS
                  </label>
                  <select
                    value={selectedNode.status}
                    onChange={(e) =>
                      handleUpdateNode(selectedNode.id, {
                        status: e.target.value as NetworkNode['status'],
                      })
                    }
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                  >
                    <option value="online">ONLINE</option>
                    <option value="warning">WARNING</option>
                    <option value="offline">OFFLINE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  IP ADDRESS
                </label>
                <input
                  type="text"
                  value={selectedNode.ip}
                  onChange={(e) => handleUpdateNode(selectedNode.id, { ip: e.target.value })}
                  className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  SSID / VLAN
                </label>
                <input
                  type="text"
                  value={selectedNode.vlan}
                  onChange={(e) => handleUpdateNode(selectedNode.id, { vlan: e.target.value })}
                  className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  CATATAN TEKNIS
                </label>
                <textarea
                  rows={3}
                  value={selectedNode.notes ?? ''}
                  onChange={(e) => handleUpdateNode(selectedNode.id, { notes: e.target.value })}
                  placeholder="Port uplink, posisi rak, dll..."
                  className="w-full px-2 py-1 text-[11.5px] border border-slate-300 rounded-[2px] resize-none"
                />
              </div>

              <button
                type="button"
                onClick={handleDeleteSelected}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-mono text-red-700 border border-red-300 hover:bg-red-50 rounded-[2px] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Perangkat</span>
              </button>
            </div>
          )}

          {selectedLink && (
            <div className="space-y-2.5 text-[12px]">
              <div className="px-2.5 py-2 bg-slate-50 border border-slate-300 rounded-[2px] font-mono text-[11px]">
                <div className="text-[10px] text-slate-500">KONEKSI ANTAR PERANGKAT</div>
                <div className="mt-0.5 font-semibold text-[#0F172A]">
                  {draft.nodes.find((n) => n.id === selectedLink.sourceId)?.label ?? '?'} →{' '}
                  {draft.nodes.find((n) => n.id === selectedLink.targetId)?.label ?? '?'}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  TIPE KONEKSI
                </label>
                <select
                  value={selectedLink.medium}
                  onChange={(e) => {
                    const m = e.target.value as LinkMedium;
                    handleUpdateLink(selectedLink.id, {
                      medium: m,
                      label: LINK_MEDIUM_META[m].defaultTag,
                    });
                  }}
                  className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                >
                  <option value="lan-utp">LAN / UTP</option>
                  <option value="fiber">Fiber</option>
                  <option value="wifi">WiFi / Wireless</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  LABEL GARIS
                </label>
                <input
                  type="text"
                  value={selectedLink.label}
                  onChange={(e) => handleUpdateLink(selectedLink.id, { label: e.target.value })}
                  className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                />
              </div>

              <button
                type="button"
                onClick={handleDeleteSelected}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-mono text-red-700 border border-red-300 hover:bg-red-50 rounded-[2px] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Garis Koneksi</span>
              </button>
            </div>
          )}

          {!selected && (
            <div className="space-y-3 text-[12px]">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  LOKASI / SITE
                </label>
                <input
                  type="text"
                  value={draft.site}
                  onChange={(e) => setDraft({ ...draft, site: e.target.value })}
                  className="w-full px-2 py-1 border border-slate-300 rounded-[2px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    REVISI
                  </label>
                  <input
                    type="text"
                    value={draft.revision}
                    onChange={(e) => setDraft({ ...draft, revision: e.target.value })}
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    STATUS
                  </label>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft({ ...draft, status: e.target.value as NetworkMap['status'] })
                    }
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                  >
                    <option value="draft">DRAFT</option>
                    <option value="review">REVIEW</option>
                    <option value="published">PUBLISHED</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <div className="text-[10px] font-mono uppercase text-slate-500 mb-1.5">
                  Daftar Garis Koneksi ({draft.links.length})
                </div>
                {draft.links.length === 0 ? (
                  <div className="text-[11px] font-mono text-slate-400">
                    Belum ada garis koneksi. Gunakan tombol Connect Line di toolbar atas.
                  </div>
                ) : (
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {draft.links.map((l) => {
                      const s = draft.nodes.find((n) => n.id === l.sourceId)?.label ?? '?';
                      const t = draft.nodes.find((n) => n.id === l.targetId)?.label ?? '?';
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setSelected({ kind: 'link', id: l.id })}
                          className="w-full px-2 py-1 text-left text-[10.5px] font-mono border border-slate-200 hover:border-[#0369A1] bg-slate-50 rounded-[2px] flex items-center justify-between gap-1 cursor-pointer"
                        >
                          <span className="truncate">
                            {s} → {t}
                          </span>
                          <span className="text-slate-500 shrink-0">{l.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
