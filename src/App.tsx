import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import {
  INITIAL_FLOOR_PLANS,
  INITIAL_MAPS,
  INITIAL_SETTINGS,
} from './data/mockData';
import type { FloorPlan, NetworkMap, RouteId, StudioSettings } from './types';
import { loadStoredFloorPlans, saveStoredFloorPlans } from './utils/floorPlanUtils';
import { loadStoredMaps, saveStoredMaps } from './utils/mapUtils';
import { loadStoredSettings, saveStoredSettings } from './utils/settingsUtils';
import { DashboardPage } from './pages/DashboardPage';
import { MapListPage } from './pages/MapListPage';
import { CreateMapPage } from './pages/CreateMapPage';
import { FloorPlanListPage } from './pages/FloorPlanListPage';
import { CreateFloorPlanPage } from './pages/CreateFloorPlanPage';
import { SettingsPage } from './pages/SettingsPage';

const ROUTE_META: Record<RouteId, { section: string; label: string }> = {
  dashboard: { section: 'Overview', label: 'Dashboard' },
  'map-list': { section: 'Mapping', label: 'Map List' },
  'map-create': { section: 'Mapping', label: 'Create new Map' },
  'floor-list': { section: 'Floor Plan', label: 'List' },
  'floor-create': { section: 'Floor Plan', label: 'Create new Floor Plan' },
  settings: { section: 'System', label: 'Settings' },
};

export function App() {
  const [activeRoute, setActiveRoute] = useState<RouteId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [maps, setMaps] = useState<NetworkMap[]>(() => loadStoredMaps(INITIAL_MAPS));
  const [floorPlans, setFloorPlans] = useState<FloorPlan[]>(() =>
    loadStoredFloorPlans(INITIAL_FLOOR_PLANS)
  );
  const [settings, setSettings] = useState<StudioSettings>(() =>
    loadStoredSettings(INITIAL_SETTINGS)
  );

  const [editingMapId, setEditingMapId] = useState<string | null>(null);
  const [editingFloorId, setEditingFloorId] = useState<string | null>(null);

  useEffect(() => {
    saveStoredMaps(maps);
  }, [maps]);

  useEffect(() => {
    saveStoredFloorPlans(floorPlans);
  }, [floorPlans]);

  useEffect(() => {
    saveStoredSettings(settings);
  }, [settings]);

  const handleNavigate = (route: RouteId) => {
    if (route === 'map-create') setEditingMapId(null);
    if (route === 'floor-create') setEditingFloorId(null);
    setActiveRoute(route);
  };

  const handleOpenMap = (mapId: string) => {
    setEditingMapId(mapId);
    setActiveRoute('map-create');
  };

  const handleOpenFloorPlan = (fpId: string) => {
    setEditingFloorId(fpId);
    setActiveRoute('floor-create');
  };

  const handleSaveMap = (savedMap: NetworkMap) => {
    setMaps((prev) => {
      const exists = prev.some((m) => m.id === savedMap.id);
      return exists ? prev.map((m) => (m.id === savedMap.id ? savedMap : m)) : [savedMap, ...prev];
    });
    setEditingMapId(savedMap.id);
  };

  const handleDeleteMap = (mapId: string) => {
    setMaps((prev) => prev.filter((m) => m.id !== mapId));
    if (editingMapId === mapId) {
      setEditingMapId(null);
    }
  };

  const handleSaveFloorPlan = (savedFp: FloorPlan) => {
    setFloorPlans((prev) => {
      const exists = prev.some((fp) => fp.id === savedFp.id);
      return exists ? prev.map((fp) => (fp.id === savedFp.id ? savedFp : fp)) : [savedFp, ...prev];
    });
    setEditingFloorId(savedFp.id);
  };

  const handleDeleteFloorPlan = (fpId: string) => {
    setFloorPlans((prev) => prev.filter((fp) => fp.id !== fpId));
    if (editingFloorId === fpId) {
      setEditingFloorId(null);
    }
  };

  const handleResetSampleData = () => {
    setFloorPlans(INITIAL_FLOOR_PLANS);
    setMaps(INITIAL_MAPS);
    setSettings(INITIAL_SETTINGS);
    setEditingFloorId(null);
    setEditingMapId(null);
  };

  const editingMap = editingMapId ? maps.find((m) => m.id === editingMapId) ?? null : null;
  const editingFloor = editingFloorId
    ? floorPlans.find((fp) => fp.id === editingFloorId) ?? null
    : null;

  const meta = ROUTE_META[activeRoute];

  return (
    <div
      data-theme={settings.theme}
      className="studio-shell h-screen w-screen overflow-hidden flex bg-[#F4F6F8] text-[#0F172A]"
    >
      {/* Left Multi-level Sidebar */}
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        settings={settings}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      {/* Right Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Architectural Breadcrumb & Status Bar */}
        <header className="h-12 shrink-0 bg-white border-b border-slate-300 px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-[12px] font-mono">
            <span className="text-slate-400">BINA NETPLAN</span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500 uppercase">{meta.section}</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-[#0F172A]">{meta.label}</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="hidden sm:inline-block px-2 py-0.5 border border-slate-300 bg-slate-50 text-slate-600 rounded-[2px]">
              {settings.organizationName}
            </span>
            <span className="px-2 py-0.5 border border-[#0369A1]/40 bg-[#0369A1]/10 text-[#0369A1] rounded-[2px]">
              STUDIO · READY
            </span>
          </div>
        </header>

        {/* Main Dot-Pattern Workspace Container */}
        <main className="flex-1 min-h-0 bg-dot-pattern overflow-hidden">
          {activeRoute === 'dashboard' && (
            <DashboardPage
              maps={maps}
              floorPlans={floorPlans}
              settings={settings}
              onNavigate={handleNavigate}
              onOpenMap={handleOpenMap}
              onOpenFloorPlan={handleOpenFloorPlan}
            />
          )}

          {activeRoute === 'map-list' && (
            <MapListPage
              maps={maps}
              onNavigate={handleNavigate}
              onOpenMap={handleOpenMap}
              onDeleteMap={handleDeleteMap}
            />
          )}

          {activeRoute === 'map-create' && (
            <CreateMapPage
              key={editingMap?.id ?? 'new-map'}
              activeMap={editingMap}
              floorPlans={floorPlans}
              settings={settings}
              onSaveMap={handleSaveMap}
            />
          )}

          {activeRoute === 'floor-list' && (
            <FloorPlanListPage
              floorPlans={floorPlans}
              onNavigate={handleNavigate}
              onOpenFloorPlan={handleOpenFloorPlan}
              onDeleteFloorPlan={handleDeleteFloorPlan}
            />
          )}

          {activeRoute === 'floor-create' && (
            <CreateFloorPlanPage
              key={editingFloor?.id ?? 'new-floor'}
              activeFloorPlan={editingFloor}
              settings={settings}
              onSaveFloorPlan={handleSaveFloorPlan}
            />
          )}

          {activeRoute === 'settings' && (
            <SettingsPage
              settings={settings}
              onUpdateSettings={setSettings}
              onResetSampleData={handleResetSampleData}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
