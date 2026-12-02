import React, { useState } from 'react';
import { PlusSquare, Search, ArrowUpRight, FileJson, Trash2 } from 'lucide-react';
import type { NetworkMap, RouteId } from '../types';

interface MapListPageProps {
  maps: NetworkMap[];
  onNavigate: (route: RouteId) => void;
  onOpenMap: (mapId: string) => void;
  onDeleteMap: (mapId: string) => void;
}

const STATUS_BADGE: Record<NetworkMap['status'], string> = {
  published: 'border-emerald-700/40 bg-emerald-50 text-emerald-800',
  review: 'border-amber-700/40 bg-amber-50 text-amber-800',
  draft: 'border-slate-400 bg-slate-100 text-slate-700',
};

export const MapListPage: React.FC<MapListPageProps> = ({
  maps,
  onNavigate,
  onOpenMap,
  onDeleteMap,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | NetworkMap['status']>('all');
  const [previewJsonMap, setPreviewJsonMap] = useState<NetworkMap | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = maps.filter((m) => {
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      m.code.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.site.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="h-full flex flex-col p-4 gap-3 overflow-auto">
      {/* Toolbar Header */}
      <div className="bg-white border border-slate-300 rounded-[2px] p-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[15px] font-semibold text-[#0F172A] tracking-tight">
            Mapping Registry — Map List
          </h1>
          <p className="text-[12px] text-slate-500">
            Daftar topologi jaringan aktif yang siap disinkronkan ke JSONB PostgreSQL atau dibuka di kanvas studio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('map-create')}
          className="flex items-center gap-1.5 bg-[#0F172A] hover:bg-[#0369A1] text-white px-3 py-1.5 text-[12px] font-mono rounded-[2px] transition-colors cursor-pointer"
        >
          <PlusSquare className="w-3.5 h-3.5" />
          <span>Create new Map</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-300 rounded-[2px] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode map, nama, atau lokasi site..."
            className="w-full pl-8 pr-2.5 py-1 text-[12px] border border-slate-300 rounded-[2px] bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0369A1]"
          />
        </div>

        <div className="flex items-center gap-1">
          {(['all', 'published', 'review', 'draft'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-2.5 py-1 text-[11px] font-mono uppercase border rounded-[2px] cursor-pointer ${
                statusFilter === status
                  ? 'bg-[#0369A1] text-white border-[#0369A1]'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-300 rounded-[2px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-50 text-[10.5px] font-mono uppercase tracking-wider text-slate-600">
              <th className="py-2.5 px-3 border-r border-slate-200">Code</th>
              <th className="py-2.5 px-3 border-r border-slate-200">Map Title</th>
              <th className="py-2.5 px-3 border-r border-slate-200">Site / Floor Plan</th>
              <th className="py-2.5 px-3 border-r border-slate-200 text-right">Nodes</th>
              <th className="py-2.5 px-3 border-r border-slate-200 text-right">Links</th>
              <th className="py-2.5 px-3 border-r border-slate-200">Status</th>
              <th className="py-2.5 px-3 border-r border-slate-200">Updated</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-[12.5px]">
            {filtered.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50/80">
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono font-semibold text-[#0F172A] whitespace-nowrap">
                  {m.code}
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200">
                  <div className="font-medium text-[#0F172A]">{m.name}</div>
                  <div className="text-[10.5px] font-mono text-slate-500">REV {m.revision}</div>
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200">
                  <div className="text-slate-700">{m.site}</div>
                  <div className="text-[10.5px] font-mono text-slate-500">{m.floorPlanName}</div>
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-right tabular-nums">
                  {m.nodes.length}
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 font-mono text-right tabular-nums">
                  {m.links.length}
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200">
                  <span
                    className={`inline-block px-1.5 py-0.5 text-[10px] font-mono uppercase border rounded-[2px] ${
                      STATUS_BADGE[m.status]
                    }`}
                  >
                    {m.status}
                  </span>
                </td>
                <td className="py-2.5 px-3 border-r border-slate-200 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                  <div>{m.updatedAt}</div>
                  <div>{m.updatedBy}</div>
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewJsonMap(m)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 rounded-[2px] cursor-pointer"
                    >
                      <FileJson className="w-3 h-3" />
                      <span>JSON</span>
                    </button>
                    {confirmDeleteId === m.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMap(m.id);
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
                        onClick={() => setConfirmDeleteId(m.id)}
                        title="Hapus Peta"
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-slate-300 bg-white hover:border-red-400 hover:text-red-700 text-slate-600 rounded-[2px] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenMap(m.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-[#0369A1] bg-[#0369A1] hover:bg-[#0F172A] text-white rounded-[2px] cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="py-8 text-center font-mono text-[12px] text-slate-500">
                  Tidak ada map yang cocok dengan filter pencarian.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Inline JSON Payload Inspector when requested */}
      {previewJsonMap && (
        <div className="bg-[#0F172A] text-slate-200 border border-slate-700 rounded-[2px]">
          <div className="px-3 py-2 border-b border-slate-700 flex items-center justify-between text-[11px] font-mono">
            <span>POSTGRES JSONB PAYLOAD PREVIEW — {previewJsonMap.code}</span>
            <button
              type="button"
              onClick={() => setPreviewJsonMap(null)}
              className="px-2 py-0.5 border border-slate-600 hover:bg-slate-800 text-slate-300 rounded-[2px] cursor-pointer"
            >
              CLOSE
            </button>
          </div>
          <pre className="p-3 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
            {JSON.stringify(previewJsonMap, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
