import React, { useState } from 'react';
import {
  LayoutDashboard,
  Network,
  Layers,
  Settings,
  ChevronDown,
  ChevronRight,
  List,
  PlusSquare,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { RouteId, StudioSettings } from '../types';

interface SidebarProps {
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  settings: StudioSettings;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  onNavigate,
  settings,
  collapsed,
  onToggleCollapse,
}) => {
  const [mappingOpen, setMappingOpen] = useState(true);
  const [floorPlanOpen, setFloorPlanOpen] = useState(true);

  const isMappingActive = activeRoute === 'map-list' || activeRoute === 'map-create';
  const isFloorActive = activeRoute === 'floor-list' || activeRoute === 'floor-create';

  return (
    <aside
      className={`${
        collapsed ? 'w-14' : 'w-64'
      } shrink-0 bg-white border-r border-slate-300 flex flex-col justify-between transition-[width] duration-150 select-none`}
    >
      <div>
        {/* Brand Header */}
        <div className="h-12 px-3 border-b border-slate-300 flex items-center justify-between bg-[#0F172A] text-white">
          {!collapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 border border-slate-500 bg-[#0369A1] flex items-center justify-center shrink-0 rounded-[2px]">
                <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="2" y="2" width="4" height="4" />
                  <rect x="10" y="2" width="4" height="4" />
                  <rect x="6" y="10" width="4" height="4" />
                  <path d="M6 4h4M4 6v2h4v2M12 6v2H8" />
                </svg>
              </div>
              <div className="truncate">
                <div className="text-[13px] font-semibold tracking-tight leading-none">
                  Bina Netplan
                </div>
                <div className="text-[10px] font-mono text-slate-400 tracking-wider uppercase mt-0.5">
                  | STUDIO v1.0
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded-[2px] border border-transparent hover:border-slate-600 cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Section Label */}
        {!collapsed && (
          <div className="px-3 pt-3 pb-1.5 text-[10px] font-mono font-semibold uppercase tracking-widest text-slate-400">
            Workspace Navigation
          </div>
        )}

        {/* Primary Menu */}
        <nav className="px-2 py-1 space-y-0.5" aria-label="Main Navigation">
          {/* Dashboard */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            title="Dashboard"
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium rounded-[2px] border transition-colors cursor-pointer ${
              activeRoute === 'dashboard'
                ? 'bg-slate-100 text-[#0F172A] border-slate-300 border-l-2 border-l-[#0369A1]'
                : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0 text-slate-700" strokeWidth={1.75} />
            {!collapsed && <span className="truncate">Dashboard</span>}
          </button>

          {/* Mapping Group */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                if (collapsed) {
                  onNavigate('map-list');
                } else {
                  setMappingOpen((prev) => !prev);
                }
              }}
              title="Mapping"
              className={`w-full flex items-center justify-between px-2.5 py-2 text-[13px] font-medium rounded-[2px] border transition-colors cursor-pointer ${
                isMappingActive
                  ? 'bg-slate-50 text-[#0F172A] border-slate-200'
                  : 'border-transparent text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Network className="w-4 h-4 shrink-0 text-slate-700" strokeWidth={1.75} />
                {!collapsed && <span className="truncate">Mapping</span>}
              </span>
              {!collapsed &&
                (mappingOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                ))}
            </button>

            {!collapsed && mappingOpen && (
              <div className="ml-4 mt-0.5 pl-2.5 border-l border-slate-300 space-y-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('map-list')}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] rounded-[2px] border transition-colors cursor-pointer ${
                    activeRoute === 'map-list'
                      ? 'bg-[#0369A1]/10 text-[#0369A1] font-semibold border-[#0369A1]/40'
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                  }`}
                >
                  <List className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Map List</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('map-create')}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] rounded-[2px] border transition-colors cursor-pointer ${
                    activeRoute === 'map-create'
                      ? 'bg-[#0369A1]/10 text-[#0369A1] font-semibold border-[#0369A1]/40'
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                  }`}
                >
                  <PlusSquare className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Create new Map</span>
                </button>
              </div>
            )}
          </div>

          {/* Floor Plan Group */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                if (collapsed) {
                  onNavigate('floor-list');
                } else {
                  setFloorPlanOpen((prev) => !prev);
                }
              }}
              title="Floor Plan"
              className={`w-full flex items-center justify-between px-2.5 py-2 text-[13px] font-medium rounded-[2px] border transition-colors cursor-pointer ${
                isFloorActive
                  ? 'bg-slate-50 text-[#0F172A] border-slate-200'
                  : 'border-transparent text-slate-700 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Layers className="w-4 h-4 shrink-0 text-slate-700" strokeWidth={1.75} />
                {!collapsed && <span className="truncate">Floor Plan</span>}
              </span>
              {!collapsed &&
                (floorPlanOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                ))}
            </button>

            {!collapsed && floorPlanOpen && (
              <div className="ml-4 mt-0.5 pl-2.5 border-l border-slate-300 space-y-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('floor-list')}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] rounded-[2px] border transition-colors cursor-pointer ${
                    activeRoute === 'floor-list'
                      ? 'bg-[#0369A1]/10 text-[#0369A1] font-semibold border-[#0369A1]/40'
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                  }`}
                >
                  <List className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('floor-create')}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] rounded-[2px] border transition-colors cursor-pointer ${
                    activeRoute === 'floor-create'
                      ? 'bg-[#0369A1]/10 text-[#0369A1] font-semibold border-[#0369A1]/40'
                      : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                  }`}
                >
                  <PlusSquare className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Create new Floor Plan</span>
                </button>
              </div>
            )}
          </div>

          {/* Settings */}
          <div className="pt-1 border-t border-slate-200 mt-2">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              title="Settings"
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium rounded-[2px] border transition-colors cursor-pointer ${
                activeRoute === 'settings'
                  ? 'bg-slate-100 text-[#0F172A] border-slate-300 border-l-2 border-l-[#0369A1]'
                  : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0 text-slate-700" strokeWidth={1.75} />
              {!collapsed && <span className="truncate">Settings</span>}
            </button>
          </div>
        </nav>
      </div>

      {/* Footer Technical Spec Strip */}
      {!collapsed && (
        <div className="border-t border-slate-300 bg-slate-50 p-3 text-[11px] font-mono text-slate-600 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-700 font-medium">
              <Database className="w-3.5 h-3.5 text-[#0369A1]" />
              {settings.storageDriver === 'postgres-api'
                ? settings.backendTarget === 'golang-pg'
                  ? 'GO + PG_JSONB'
                  : 'LARAVEL + PG'
                : 'LOCAL_JSON'}
            </span>
            <span className="px-1.5 py-0.5 bg-white border border-slate-300 text-[10px] text-emerald-700 rounded-[2px]">
              READY
            </span>
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500">
            <span>PITCH: {settings.gridPitchPx}px</span>
            <span>OPERATOR: {settings.technicianHandle}</span>
          </div>
        </div>
      )}
    </aside>
  );
};
