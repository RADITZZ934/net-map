import React, { useState } from 'react';
import { PlusSquare, Search, ArrowUpRight, Layers, Download, Trash2 } from 'lucide-react';
import type { FloorPlan, RouteId } from '../types';
import { downloadFloorPlanJson } from '../utils/floorPlanUtils';

interface FloorPlanListPageProps {
  floorPlans: FloorPlan[];
  onNavigate: (route: RouteId) => void;
  onOpenFloorPlan: (fpId: string) => void;
  onDeleteFloorPlan: (fpId: string) => void;
}

export const FloorPlanListPage: React.FC<FloorPlanListPageProps> = ({
  floorPlans,
  onNavigate,
  onOpenFloorPlan,
  onDeleteFloorPlan,
}) => {
  const [query, setQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = floorPlans.filter((fp) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      fp.code.toLowerCase().includes(q) ||
      fp.name.toLowerCase().includes(q) ||
      fp.building.toLowerCase().includes(q)
    );
  });

  return (
    <div className="h-full flex flex-col p-4 gap-3 overflow-auto">
      {/* Header */}
      <div className="bg-white border border-slate-300 rounded-[2px] p-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[15px] font-semibold text-[#0F172A] tracking-tight">
            Floor Plan — List
          </h1>
          <p className="text-[12px] text-slate-500">
            Denah arsitektural gedung tersimpan di penyimpanan lokal. Buka ulang untuk mengedit, ekspor JSON, atau hapus denah.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('floor-create')}
          className="flex items-center gap-1.5 bg-[#0F172A] hover:bg-[#0369A1] text-white px-3 py-1.5 text-[12px] font-mono rounded-[2px] transition-colors cursor-pointer"
        >
          <PlusSquare className="w-3.5 h-3.5" />
          <span>Create new Floor Plan</span>
        </button>
      </div>

      {/* Search Strip */}
      <div className="bg-white border border-slate-300 rounded-[2px] px-3 py-2 flex items-center justify-between gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode denah, nama gedung, atau lantai..."
            className="w-full pl-8 pr-2.5 py-1 text-[12px] border border-slate-300 rounded-[2px] bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0369A1]"
          />
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          {filtered.length} / {floorPlans.length} RECORDS
        </span>
      </div>

      {/* Architectural Table */}
      <div className="bg-white border border-slate-300 rounded-[2px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-50 text-[10.5px] font-mono uppercase tracking-wider text-slate-600">
              <th className="py-2.5 px-3 border-r border-slate-200">Code</th>
              <th className="py-2.5 px-3 border-r border-slate-200">Floor Plan Name</th>
              <th className="py-2.5 px-3 border-r border-slate-200">Building / Level</th>
              <th className="py-2.5 px-3 border-r border-slate-200 text-right">Dimensions</th>
              <th className="py-2.5 px-3 border-r border-slate-200 text-right">Elements</th>
              <th className="py-2.5 px-3 border-r border-slate-200">Status</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-[12.5px]">
            {filtered.map((fp) => (
              <tr key={fp.id} className="hover:bg-slate-50/80">
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-semibold text-[#0F172A] whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#0369A1]" />
                    {fp.code}
                  </span>
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200">
                  <div className="font-medium text-[#0F172A]">{fp.name}</div>
                  <div className="text-[10.5px] font-mono text-slate-500">
                    {fp.revision} · {fp.updatedAt}
                  </div>
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200">
                  <div className="text-slate-700">{fp.building}</div>
                  <div className="text-[10.5px] font-mono text-slate-500">LEVEL {fp.level}</div>
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-right tabular-nums whitespace-nowrap">
                  {fp.widthMeters}m × {fp.heightMeters}m
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-right tabular-nums text-[11px] text-slate-600 whitespace-nowrap">
                  {fp.zones.length}R · {fp.walls.length}D · {fp.doors.length}P · {fp.labels.length}L
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200">
                  <span
                    className={`inline-block px-1.5 py-0.5 text-[10px] font-mono uppercase border rounded-[2px] ${
                      fp.status === 'approved'
                        ? 'border-emerald-700/40 bg-emerald-50 text-emerald-800'
                        : 'border-slate-400 bg-slate-100 text-slate-700'
                    }`}
                  >
                    {fp.status}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => downloadFloorPlanJson(fp)}
                      title="Export JSON"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded-[2px] cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>JSON</span>
                    </button>

                    {confirmDeleteId === fp.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteFloorPlan(fp.id);
                          setConfirmDeleteId(null);
                        }}
                        onBlur={() => setConfirmDeleteId(null)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-red-600 bg-red-600 text-white rounded-[2px] cursor-pointer"
                      >
                        <span>Confirm?</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(fp.id)}
                        title="Hapus Denah"
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:border-red-400 hover:text-red-700 text-slate-600 rounded-[2px] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenFloorPlan(fp.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono border border-[#0369A1] bg-[#0369A1] hover:bg-[#0F172A] text-white rounded-[2px] cursor-pointer"
                    >
                      <span>Edit</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center font-mono text-[12px] text-slate-500">
                  Tidak ada floor plan ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
