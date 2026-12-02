import React, { useEffect, useState } from 'react';
import { Check, Database, Grid, Moon, RotateCcw, Save, Sun } from 'lucide-react';
import type { StudioSettings } from '../types';

interface SettingsPageProps {
  settings: StudioSettings;
  onUpdateSettings: (next: StudioSettings) => void;
  onResetSampleData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  onResetSampleData,
}) => {
  const [form, setForm] = useState<StudioSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const handleThemeChange = (theme: StudioSettings['theme']) => {
    const next = { ...form, theme };
    setForm(next);
    onUpdateSettings(next);
  };

  const handleConfirmReset = () => {
    onResetSampleData();
    setConfirmReset(false);
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2000);
  };

  return (
    <div className="h-full overflow-auto p-4">
      <form onSubmit={handleSave} className="max-w-4xl space-y-4">
        {/* Header */}
        <div className="bg-white border border-slate-300 rounded-[2px] p-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-[15px] font-semibold text-[#0F172A] tracking-tight">
              Studio Settings
            </h1>
            <p className="text-[12px] text-slate-500">
              Konfigurasi ukuran grid snap, tema terang/gelap, visibilitas label/IP kanvas, dan reset data contoh.
            </p>
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 bg-[#0F172A] hover:bg-[#0369A1] text-white px-3 py-1.5 text-[12px] font-mono rounded-[2px] cursor-pointer transition-colors"
          >
            {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{saved ? 'APPLIED' : 'SAVE SETTINGS'}</span>
          </button>
        </div>

        {/* Section 1: Theme & Canvas Grid */}
        <div className="bg-white border border-slate-300 rounded-[2px]">
          <div className="px-3 py-2 border-b border-slate-300 bg-slate-50 flex items-center gap-2">
            <Grid className="w-3.5 h-3.5 text-[#0369A1]" />
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A]">
              Tampilan, Grid Snap & Visibilitas Kanvas
            </span>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px]">
            <div>
              <label className="block text-[10.5px] font-mono text-slate-500 mb-1">
                TEMA STUDIO
              </label>
              <div className="grid grid-cols-2 border border-slate-300 rounded-[2px] divide-x divide-slate-300">
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 text-[12px] font-mono cursor-pointer ${
                    form.theme === 'light'
                      ? 'bg-[#0369A1] text-white font-semibold'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Tema Terang</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 text-[12px] font-mono cursor-pointer ${
                    form.theme === 'dark'
                      ? 'bg-[#0369A1] text-white font-semibold'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Tema Gelap</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono text-slate-500 mb-1">
                UKURAN GRID SNAP (PX)
              </label>
              <select
                value={form.gridPitchPx}
                onChange={(e) => setForm({ ...form, gridPitchPx: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-[2px] bg-white"
              >
                <option value={16}>16px (Fine Technical)</option>
                <option value={20}>20px (Standard 1.0m)</option>
                <option value={24}>24px (Medium)</option>
                <option value={32}>32px (Coarse Site)</option>
              </select>
            </div>

            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.snapToGrid}
                  onChange={(e) => setForm({ ...form, snapToGrid: e.target.checked })}
                  className="accent-[#0369A1]"
                />
                <span className="font-mono text-[12px]">Aktifkan Snap-to-Grid otomatis</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showCoordinates}
                  onChange={(e) => setForm({ ...form, showCoordinates: e.target.checked })}
                  className="accent-[#0369A1]"
                />
                <span className="font-mono text-[12px]">Tampilkan koordinat X/Y di HUD</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showDeviceIpOnCanvas}
                  onChange={(e) =>
                    setForm({ ...form, showDeviceIpOnCanvas: e.target.checked })
                  }
                  className="accent-[#0369A1]"
                />
                <span className="font-mono text-[12px]">Tampilkan IP & VLAN perangkat di kanvas</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showLinkLabelsOnCanvas}
                  onChange={(e) =>
                    setForm({ ...form, showLinkLabelsOnCanvas: e.target.checked })
                  }
                  className="accent-[#0369A1]"
                />
                <span className="font-mono text-[12px]">Tampilkan label kabel koneksi di kanvas</span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 2: Centralized Persistence Architecture */}
        <div className="bg-white border border-slate-300 rounded-[2px]">
          <div className="px-3 py-2 border-b border-slate-300 bg-slate-50 flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-[#0369A1]" />
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0F172A]">
              Centralized Database Sync (Multi-Technician Ready)
            </span>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-[12.5px]">
            <div>
              <label className="block text-[10.5px] font-mono text-slate-500 mb-1">
                ORGANIZATION
              </label>
              <input
                type="text"
                value={form.organizationName}
                onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-[2px]"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-mono text-slate-500 mb-1">
                TECHNICIAN HANDLE
              </label>
              <input
                type="text"
                value={form.technicianHandle}
                onChange={(e) => setForm({ ...form, technicianHandle: e.target.value })}
                className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-[2px]"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-mono text-slate-500 mb-1">
                STORAGE DRIVER
              </label>
              <select
                value={form.storageDriver}
                onChange={(e) =>
                  setForm({
                    ...form,
                    storageDriver: e.target.value as StudioSettings['storageDriver'],
                  })
                }
                className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-[2px] bg-white"
              >
                <option value="local-json">Local JSON Workspace</option>
                <option value="postgres-api">Server REST API + PostgreSQL JSONB</option>
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-mono text-slate-500 mb-1">
                BACKEND ENGINE TARGET
              </label>
              <select
                value={form.backendTarget}
                onChange={(e) =>
                  setForm({
                    ...form,
                    backendTarget: e.target.value as StudioSettings['backendTarget'],
                  })
                }
                className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-[2px] bg-white"
              >
                <option value="golang-pg">Go (Golang) + PostgreSQL</option>
                <option value="laravel-pg">Laravel (PHP) + PostgreSQL</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10.5px] font-mono text-slate-500 mb-1">
                API ENDPOINT URL
              </label>
              <input
                type="text"
                value={form.apiBaseUrl}
                onChange={(e) => setForm({ ...form, apiBaseUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded-[2px] bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Reset Sample Data */}
        <div className="bg-white border border-slate-300 rounded-[2px] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-semibold text-[#0F172A]">
              Reset Data Contoh Awal
            </div>
            <div className="text-[11.5px] text-slate-500">
              Mengembalikan seluruh Floor Plan, Network Map, dan pengaturan kanvas ke data contoh awal.
            </div>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 text-[11.5px] font-mono border border-slate-300 rounded-[2px] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3 py-1.5 text-[11.5px] font-mono bg-red-600 hover:bg-red-700 text-white rounded-[2px] cursor-pointer"
              >
                Konfirmasi Reset
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11.5px] font-mono border border-red-300 text-red-700 hover:bg-red-50 rounded-[2px] cursor-pointer"
            >
              {resetDone ? <Check className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
              <span>{resetDone ? 'Data Direset' : 'Reset Data Contoh'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
