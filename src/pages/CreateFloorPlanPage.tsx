import React, { useState } from 'react';
import {
  Check,
  DoorOpen,
  Download,
  Magnet,
  Minus,
  Save,
  Square,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  FloorDoor,
  FloorLabel,
  FloorPlan,
  FloorWall,
  FloorZone,
  SelectedFloorElement,
  StudioSettings,
  ZoneType,
} from '../types';
import { DotCanvasViewport } from '../components/DotCanvasViewport';
import { FloorPlanEditorCanvas } from '../components/FloorPlanEditorCanvas';
import { downloadFloorPlanJson, snapToGridValue } from '../utils/floorPlanUtils';

interface CreateFloorPlanPageProps {
  activeFloorPlan: FloorPlan | null;
  settings: StudioSettings;
  onSaveFloorPlan: (fp: FloorPlan) => void;
}

export const CreateFloorPlanPage: React.FC<CreateFloorPlanPageProps> = ({
  activeFloorPlan,
  settings,
  onSaveFloorPlan,
}) => {
  const [draft, setDraft] = useState<FloorPlan>(() =>
    activeFloorPlan
      ? {
          ...activeFloorPlan,
          zones: activeFloorPlan.zones.map((z) => ({ ...z })),
          walls: activeFloorPlan.walls.map((w) => ({ ...w })),
          doors: activeFloorPlan.doors.map((d) => ({ ...d })),
          labels: activeFloorPlan.labels.map((l) => ({ ...l })),
        }
      : {
          id: `fp-${Date.now()}`,
          code: `FP-NEW-${String(Math.floor(10 + Math.random() * 89))}`,
          name: 'Denah Lantai Baru',
          building: 'HQ Tower B',
          level: 'L1',
          widthMeters: 42,
          heightMeters: 26,
          gridScalePx: settings.gridPitchPx,
          revision: 'REV-0.1',
          status: 'draft',
          updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          zones: [
            {
              id: 'draft-z1',
              code: 'Z-01',
              name: 'Ruang MDF / Server',
              x: 60,
              y: 60,
              width: 180,
              height: 140,
              zoneType: 'server-room',
            },
            {
              id: 'draft-z2',
              code: 'Z-02',
              name: 'Area Operasional',
              x: 240,
              y: 60,
              width: 280,
              height: 200,
              zoneType: 'office',
            },
          ],
          walls: [
            {
              id: 'draft-w1',
              label: 'Dinding Sekat MDF',
              x1: 240,
              y1: 60,
              x2: 240,
              y2: 260,
              thickness: 4,
              wallType: 'partition',
            },
          ],
          doors: [
            {
              id: 'draft-d1',
              label: 'Pintu Utama MDF',
              x: 240,
              y: 140,
              width: 40,
              orientation: 'vertical',
              swing: 'in',
            },
          ],
          labels: [
            {
              id: 'draft-l1',
              text: 'RACK SERVER UTAMA',
              subtext: '42U Cabinet',
              x: 80,
              y: 160,
            },
          ],
        }
  );

  const [snapEnabled, setSnapEnabled] = useState<boolean>(settings.snapToGrid);
  const [selected, setSelected] = useState<SelectedFloorElement>(
    draft.zones[0] ? { kind: 'zone', id: draft.zones[0].id } : null
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const pitch = settings.gridPitchPx;
  const snap = (v: number) => snapToGridValue(v, pitch, snapEnabled);

  const handleAddZone = () => {
    const idx = draft.zones.length + 1;
    const newZone: FloorZone = {
      id: `zone-${Date.now()}`,
      code: `Z-${String(idx).padStart(2, '0')}`,
      name: `Ruangan ${idx}`,
      x: snap(80 + ((idx * 40) % 260)),
      y: snap(100 + ((idx * 40) % 180)),
      width: snap(180),
      height: snap(120),
      zoneType: 'office',
    };
    setDraft((prev) => ({ ...prev, zones: [...prev.zones, newZone] }));
    setSelected({ kind: 'zone', id: newZone.id });
  };

  const handleAddWall = () => {
    const idx = draft.walls.length + 1;
    const offset = snap((idx * 20) % 120);
    const newWall: FloorWall = {
      id: `wall-${Date.now()}`,
      label: `Dinding ${idx}`,
      x1: snap(100 + offset),
      y1: snap(80 + offset),
      x2: snap(260 + offset),
      y2: snap(80 + offset),
      thickness: 6,
      wallType: 'concrete',
    };
    setDraft((prev) => ({ ...prev, walls: [...prev.walls, newWall] }));
    setSelected({ kind: 'wall', id: newWall.id });
  };

  const handleAddDoor = () => {
    const idx = draft.doors.length + 1;
    const newDoor: FloorDoor = {
      id: `door-${Date.now()}`,
      label: `Pintu ${idx}`,
      x: snap(160 + ((idx * 40) % 240)),
      y: snap(200 + ((idx * 20) % 100)),
      width: 40,
      orientation: 'horizontal',
      swing: 'in',
    };
    setDraft((prev) => ({ ...prev, doors: [...prev.doors, newDoor] }));
    setSelected({ kind: 'door', id: newDoor.id });
  };

  const handleAddLabel = () => {
    const idx = draft.labels.length + 1;
    const newLabel: FloorLabel = {
      id: `lbl-${Date.now()}`,
      text: `AREA ${idx}`,
      subtext: 'Catatan Teknis',
      x: snap(120 + ((idx * 40) % 260)),
      y: snap(140 + ((idx * 40) % 160)),
    };
    setDraft((prev) => ({ ...prev, labels: [...prev.labels, newLabel] }));
    setSelected({ kind: 'label', id: newLabel.id });
  };

  const updateZone = (id: string, patch: Partial<FloorZone>) => {
    setDraft((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)),
    }));
  };

  const updateWall = (id: string, patch: Partial<FloorWall>) => {
    setDraft((prev) => ({
      ...prev,
      walls: prev.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const updateDoor = (id: string, patch: Partial<FloorDoor>) => {
    setDraft((prev) => ({
      ...prev,
      doors: prev.doors.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  };

  const updateLabel = (id: string, patch: Partial<FloorLabel>) => {
    setDraft((prev) => ({
      ...prev,
      labels: prev.labels.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const handleDeleteSelected = () => {
    if (!selected) return;
    setDraft((prev) => {
      if (selected.kind === 'zone') {
        return { ...prev, zones: prev.zones.filter((z) => z.id !== selected.id) };
      }
      if (selected.kind === 'wall') {
        return { ...prev, walls: prev.walls.filter((w) => w.id !== selected.id) };
      }
      if (selected.kind === 'door') {
        return { ...prev, doors: prev.doors.filter((d) => d.id !== selected.id) };
      }
      return { ...prev, labels: prev.labels.filter((l) => l.id !== selected.id) };
    });
    setSelected(null);
  };

  const handleSave = () => {
    const updated: FloorPlan = {
      ...draft,
      gridScalePx: pitch,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setDraft(updated);
    onSaveFloorPlan(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const selectedZone =
    selected?.kind === 'zone' ? draft.zones.find((z) => z.id === selected.id) ?? null : null;
  const selectedWall =
    selected?.kind === 'wall' ? draft.walls.find((w) => w.id === selected.id) ?? null : null;
  const selectedDoor =
    selected?.kind === 'door' ? draft.doors.find((d) => d.id === selected.id) ?? null : null;
  const selectedLabel =
    selected?.kind === 'label' ? draft.labels.find((l) => l.id === selected.id) ?? null : null;

  return (
    <div className="h-full flex flex-col">
      {/* Top Drafting Toolbar */}
      <div className="bg-white border-b border-slate-300 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleAddZone}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A] rounded-[2px] cursor-pointer"
          >
            <Square className="w-3 h-3 text-[#0369A1]" />
            <span>+ Ruangan</span>
          </button>
          <button
            type="button"
            onClick={handleAddWall}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A] rounded-[2px] cursor-pointer"
          >
            <Minus className="w-3 h-3 text-[#0369A1]" />
            <span>+ Dinding/Sekat</span>
          </button>
          <button
            type="button"
            onClick={handleAddDoor}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A] rounded-[2px] cursor-pointer"
          >
            <DoorOpen className="w-3 h-3 text-[#0369A1]" />
            <span>+ Pintu</span>
          </button>
          <button
            type="button"
            onClick={handleAddLabel}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A] rounded-[2px] cursor-pointer"
          >
            <Tag className="w-3 h-3 text-[#0369A1]" />
            <span>+ Label Area</span>
          </button>

          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            className={`ml-1 flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border rounded-[2px] cursor-pointer ${
              snapEnabled
                ? 'border-[#0369A1] bg-[#0369A1]/10 text-[#0369A1]'
                : 'border-slate-300 bg-slate-50 text-slate-500'
            }`}
          >
            <Magnet className="w-3 h-3" />
            <span>SNAP: {snapEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => downloadFloorPlanJson(draft)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-[#0F172A] rounded-[2px] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0369A1]" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono bg-[#0F172A] hover:bg-[#0369A1] text-white rounded-[2px] cursor-pointer transition-colors"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedNotice ? 'SAVED TO LIST' : 'Simpan Denah'}</span>
          </button>
        </div>
      </div>

      {/* Drafting Canvas + Right Properties Panel */}
      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 p-3">
          <DotCanvasViewport
            title={`FLOOR PLAN EDITOR — ${draft.code}`}
            subtitle={`${draft.zones.length} ruang · ${draft.walls.length} dinding · ${draft.doors.length} pintu · ${draft.labels.length} label`}
            badge={draft.status.toUpperCase()}
            gridPitchPx={pitch}
            showCoordinates={settings.showCoordinates}
            onCanvasBackgroundClick={() => setSelected(null)}
          >
            <FloorPlanEditorCanvas
              floorPlan={draft}
              snapEnabled={snapEnabled}
              selected={selected}
              onSelect={setSelected}
              onUpdateZone={updateZone}
              onUpdateWall={updateWall}
              onUpdateDoor={updateDoor}
              onUpdateLabel={updateLabel}
            />
          </DotCanvasViewport>
        </div>

        {/* Right Properties Panel */}
        <aside className="w-72 shrink-0 bg-white border-l border-slate-300 p-3 flex flex-col gap-4 overflow-y-auto">
          {/* Section 1: Floor Plan Metadata */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A] border-b border-slate-200 pb-1.5">
              Properti Denah
            </div>
            <div className="space-y-2 text-[12px]">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                  NAMA DENAH
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full px-2 py-1 border border-slate-300 rounded-[2px] focus:outline-none focus:border-[#0369A1]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">KODE</label>
                  <input
                    type="text"
                    value={draft.code}
                    onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">LEVEL</label>
                  <input
                    type="text"
                    value={draft.level}
                    onChange={(e) => setDraft({ ...draft, level: e.target.value })}
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    GEDUNG
                  </label>
                  <input
                    type="text"
                    value={draft.building}
                    onChange={(e) => setDraft({ ...draft, building: e.target.value })}
                    className="w-full px-2 py-1 border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    STATUS
                  </label>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft({ ...draft, status: e.target.value as FloorPlan['status'] })
                    }
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                  >
                    <option value="draft">DRAFT</option>
                    <option value="approved">APPROVED</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    LEBAR (M)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={draft.widthMeters}
                    onChange={(e) => setDraft({ ...draft, widthMeters: Number(e.target.value) })}
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    PANJANG (M)
                  </label>
                  <input
                    type="number"
                    min={10}
                    value={draft.heightMeters}
                    onChange={(e) => setDraft({ ...draft, heightMeters: Number(e.target.value) })}
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Selected Element Inspector */}
          <div className="space-y-2.5 border-t border-slate-300 pt-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A]">
                Elemen Terpilih
              </span>
              {selected && (
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-slate-100 border border-slate-300 text-slate-700 rounded-[2px]">
                  {selected.kind}
                </span>
              )}
            </div>

            {selectedZone && (
              <div className="space-y-2 text-[12px]">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">KODE</label>
                    <input
                      type="text"
                      value={selectedZone.code}
                      onChange={(e) => updateZone(selectedZone.id, { code: e.target.value })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      NAMA RUANGAN
                    </label>
                    <input
                      type="text"
                      value={selectedZone.name}
                      onChange={(e) => updateZone(selectedZone.id, { name: e.target.value })}
                      className="w-full px-2 py-1 border border-slate-300 rounded-[2px]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">TIPE</label>
                  <select
                    value={selectedZone.zoneType}
                    onChange={(e) =>
                      updateZone(selectedZone.id, { zoneType: e.target.value as ZoneType })
                    }
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                  >
                    <option value="server-room">server-room</option>
                    <option value="idf-closet">idf-closet</option>
                    <option value="office">office</option>
                    <option value="corridor">corridor</option>
                    <option value="lobby">lobby</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">X</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedZone.x}
                      onChange={(e) => updateZone(selectedZone.id, { x: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">Y</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedZone.y}
                      onChange={(e) => updateZone(selectedZone.id, { y: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      WIDTH
                    </label>
                    <input
                      type="number"
                      step={pitch}
                      min={60}
                      value={selectedZone.width}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { width: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      HEIGHT
                    </label>
                    <input
                      type="number"
                      step={pitch}
                      min={40}
                      value={selectedZone.height}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { height: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedWall && (
              <div className="space-y-2 text-[12px]">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    LABEL DINDING
                  </label>
                  <input
                    type="text"
                    value={selectedWall.label}
                    onChange={(e) => updateWall(selectedWall.id, { label: e.target.value })}
                    className="w-full px-2 py-1 border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">TIPE</label>
                    <select
                      value={selectedWall.wallType}
                      onChange={(e) =>
                        updateWall(selectedWall.id, {
                          wallType: e.target.value as FloorWall['wallType'],
                        })
                      }
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                    >
                      <option value="concrete">concrete</option>
                      <option value="partition">partition</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      TEBAL (px)
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={selectedWall.thickness}
                      onChange={(e) =>
                        updateWall(selectedWall.id, { thickness: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">X1</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedWall.x1}
                      onChange={(e) => updateWall(selectedWall.id, { x1: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">Y1</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedWall.y1}
                      onChange={(e) => updateWall(selectedWall.id, { y1: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">X2</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedWall.x2}
                      onChange={(e) => updateWall(selectedWall.id, { x2: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">Y2</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedWall.y2}
                      onChange={(e) => updateWall(selectedWall.id, { y2: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedDoor && (
              <div className="space-y-2 text-[12px]">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    LABEL PINTU
                  </label>
                  <input
                    type="text"
                    value={selectedDoor.label}
                    onChange={(e) => updateDoor(selectedDoor.id, { label: e.target.value })}
                    className="w-full px-2 py-1 border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      ORIENTASI
                    </label>
                    <select
                      value={selectedDoor.orientation}
                      onChange={(e) =>
                        updateDoor(selectedDoor.id, {
                          orientation: e.target.value as FloorDoor['orientation'],
                        })
                      }
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                    >
                      <option value="horizontal">horizontal</option>
                      <option value="vertical">vertical</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      ARAH BUKA
                    </label>
                    <select
                      value={selectedDoor.swing}
                      onChange={(e) =>
                        updateDoor(selectedDoor.id, {
                          swing: e.target.value as FloorDoor['swing'],
                        })
                      }
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px] bg-white"
                    >
                      <option value="in">in</option>
                      <option value="out">out</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">X</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedDoor.x}
                      onChange={(e) => updateDoor(selectedDoor.id, { x: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">Y</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedDoor.y}
                      onChange={(e) => updateDoor(selectedDoor.id, { y: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                      LEBAR
                    </label>
                    <input
                      type="number"
                      step={10}
                      min={20}
                      max={80}
                      value={selectedDoor.width}
                      onChange={(e) =>
                        updateDoor(selectedDoor.id, { width: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedLabel && (
              <div className="space-y-2 text-[12px]">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    TEKS LABEL
                  </label>
                  <input
                    type="text"
                    value={selectedLabel.text}
                    onChange={(e) => updateLabel(selectedLabel.id, { text: e.target.value })}
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-0.5">
                    SUBTEKS
                  </label>
                  <input
                    type="text"
                    value={selectedLabel.subtext ?? ''}
                    onChange={(e) => updateLabel(selectedLabel.id, { subtext: e.target.value })}
                    className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">X</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedLabel.x}
                      onChange={(e) => updateLabel(selectedLabel.id, { x: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-slate-500 mb-0.5">Y</label>
                    <input
                      type="number"
                      step={pitch}
                      value={selectedLabel.y}
                      onChange={(e) => updateLabel(selectedLabel.id, { y: Number(e.target.value) })}
                      className="w-full px-2 py-1 font-mono border border-slate-300 rounded-[2px]"
                    />
                  </div>
                </div>
              </div>
            )}

            {!selected && (
              <div className="text-[11.5px] font-mono text-slate-500 leading-relaxed">
                Klik ruangan, dinding, pintu, atau label area di kanvas untuk mengubah ukuran/label, atau double-click ruangan/label untuk rename langsung.
              </div>
            )}

            {selected && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="w-full mt-2 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-mono text-red-700 border border-red-300 hover:bg-red-50 rounded-[2px] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Elemen</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
