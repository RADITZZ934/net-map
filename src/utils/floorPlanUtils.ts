import type { FloorPlan } from '../types';

const FLOOR_PLANS_STORAGE_KEY = 'bina-netplan:floor-plans:v1';

export function snapToGridValue(value: number, pitch: number, enabled: boolean): number {
  if (!enabled || pitch <= 1) return Math.round(value);
  return Math.round(value / pitch) * pitch;
}

export function normalizeFloorPlan(fp: Partial<FloorPlan> & { id: string }): FloorPlan {
  return {
    id: fp.id,
    code: fp.code ?? 'FP-UNTITLED',
    name: fp.name ?? 'Denah Tanpa Nama',
    building: fp.building ?? 'HQ Tower',
    level: fp.level ?? 'L1',
    widthMeters: fp.widthMeters ?? 40,
    heightMeters: fp.heightMeters ?? 24,
    gridScalePx: fp.gridScalePx ?? 20,
    revision: fp.revision ?? 'REV-0.1',
    status: fp.status ?? 'draft',
    updatedAt: fp.updatedAt ?? new Date().toISOString().slice(0, 16).replace('T', ' '),
    zones: fp.zones ?? [],
    walls: fp.walls ?? [],
    doors: fp.doors ?? [],
    labels: fp.labels ?? [],
  };
}

export function loadStoredFloorPlans(fallback: FloorPlan[]): FloorPlan[] {
  try {
    const raw = localStorage.getItem(FLOOR_PLANS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return fallback;
    return parsed
      .filter((item): item is Partial<FloorPlan> & { id: string } => Boolean(item && typeof item === 'object' && 'id' in item))
      .map(normalizeFloorPlan);
  } catch {
    return fallback;
  }
}

export function saveStoredFloorPlans(floorPlans: FloorPlan[]): void {
  try {
    localStorage.setItem(FLOOR_PLANS_STORAGE_KEY, JSON.stringify(floorPlans));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function buildFloorPlanExportJson(fp: FloorPlan) {
  return {
    schema: 'bina-netplan.floor-plan.v1',
    exportedAt: new Date().toISOString(),
    metadata: {
      id: fp.id,
      code: fp.code,
      name: fp.name,
      building: fp.building,
      level: fp.level,
      dimensionsMeters: {
        width: fp.widthMeters,
        height: fp.heightMeters,
      },
      gridScalePx: fp.gridScalePx,
      revision: fp.revision,
      status: fp.status,
      updatedAt: fp.updatedAt,
    },
    ruangan: fp.zones,
    dinding: fp.walls,
    pintu: fp.doors,
    label: fp.labels,
  };
}

export function downloadFloorPlanJson(fp: FloorPlan): void {
  const payload = buildFloorPlanExportJson(fp);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const safeCode = fp.code.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeCode || 'floor-plan'}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

function validateZonesArray(rawZones: unknown, fieldName: string): FloorPlan['zones'] {
  if (!Array.isArray(rawZones)) {
    throw new Error(`Properti "${fieldName}" harus berupa array daftar ruangan.`);
  }
  return rawZones.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Data ${fieldName}[${idx}] tidak valid.`);
    }
    const z = item as Record<string, unknown>;
    if (
      !isFiniteNumber(z.x) ||
      !isFiniteNumber(z.y) ||
      !isFiniteNumber(z.width) ||
      !isFiniteNumber(z.height) ||
      z.width <= 0 ||
      z.height <= 0
    ) {
      throw new Error(`Ruangan pada ${fieldName}[${idx}] harus memiliki x, y, width (> 0), dan height (> 0).`);
    }
    return {
      id: typeof z.id === 'string' && z.id ? z.id : `imp-z-${idx + 1}`,
      code: typeof z.code === 'string' && z.code ? z.code : `Z-${String(idx + 1).padStart(2, '0')}`,
      name: typeof z.name === 'string' && z.name ? z.name : `Ruangan ${idx + 1}`,
      x: z.x,
      y: z.y,
      width: z.width,
      height: z.height,
      zoneType:
        z.zoneType === 'server-room' ||
        z.zoneType === 'idf-closet' ||
        z.zoneType === 'office' ||
        z.zoneType === 'corridor' ||
        z.zoneType === 'lobby'
          ? z.zoneType
          : 'office',
    };
  });
}

function validateWallsArray(rawWalls: unknown, fieldName: string): FloorPlan['walls'] {
  if (rawWalls === undefined) return [];
  if (!Array.isArray(rawWalls)) {
    throw new Error(`Properti "${fieldName}" harus berupa array dinding.`);
  }
  return rawWalls.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Data ${fieldName}[${idx}] tidak valid.`);
    }
    const w = item as Record<string, unknown>;
    if (
      !isFiniteNumber(w.x1) ||
      !isFiniteNumber(w.y1) ||
      !isFiniteNumber(w.x2) ||
      !isFiniteNumber(w.y2)
    ) {
      throw new Error(`Dinding pada ${fieldName}[${idx}] harus memiliki koordinat x1, y1, x2, y2.`);
    }
    return {
      id: typeof w.id === 'string' && w.id ? w.id : `imp-w-${idx + 1}`,
      label: typeof w.label === 'string' ? w.label : `Dinding ${idx + 1}`,
      x1: w.x1,
      y1: w.y1,
      x2: w.x2,
      y2: w.y2,
      thickness: isFiniteNumber(w.thickness) && w.thickness > 0 ? w.thickness : 4,
      wallType: w.wallType === 'concrete' ? 'concrete' : 'partition',
    };
  });
}

function validateDoorsArray(rawDoors: unknown, fieldName: string): FloorPlan['doors'] {
  if (rawDoors === undefined) return [];
  if (!Array.isArray(rawDoors)) {
    throw new Error(`Properti "${fieldName}" harus berupa array pintu.`);
  }
  return rawDoors.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Data ${fieldName}[${idx}] tidak valid.`);
    }
    const d = item as Record<string, unknown>;
    if (!isFiniteNumber(d.x) || !isFiniteNumber(d.y) || !isFiniteNumber(d.width) || d.width <= 0) {
      throw new Error(`Pintu pada ${fieldName}[${idx}] harus memiliki x, y, dan width (> 0).`);
    }
    return {
      id: typeof d.id === 'string' && d.id ? d.id : `imp-d-${idx + 1}`,
      label: typeof d.label === 'string' ? d.label : `Pintu ${idx + 1}`,
      x: d.x,
      y: d.y,
      width: d.width,
      orientation: d.orientation === 'vertical' ? 'vertical' : 'horizontal',
      swing: d.swing === 'out' ? 'out' : 'in',
    };
  });
}

function validateLabelsArray(rawLabels: unknown, fieldName: string): FloorPlan['labels'] {
  if (rawLabels === undefined) return [];
  if (!Array.isArray(rawLabels)) {
    throw new Error(`Properti "${fieldName}" harus berupa array label area.`);
  }
  return rawLabels.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Data ${fieldName}[${idx}] tidak valid.`);
    }
    const l = item as Record<string, unknown>;
    if (!isFiniteNumber(l.x) || !isFiniteNumber(l.y) || typeof l.text !== 'string') {
      throw new Error(`Label pada ${fieldName}[${idx}] harus memiliki text, x, dan y.`);
    }
    return {
      id: typeof l.id === 'string' && l.id ? l.id : `imp-l-${idx + 1}`,
      text: l.text,
      subtext: typeof l.subtext === 'string' ? l.subtext : undefined,
      x: l.x,
      y: l.y,
    };
  });
}

export function parseImportedFloorPlanJson(rawText: string): FloorPlan {
  if (!rawText.trim()) {
    throw new Error('File JSON kosong.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File bukan JSON yang valid (kesalahan sintaks JSON).');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Struktur root JSON harus berupa objek denah, bukan array.');
  }

  const obj = parsed as Record<string, unknown>;

  if ('nodes' in obj && 'links' in obj) {
    throw new Error(
      'File ini adalah peta jaringan (Network Map), bukan denah bangunan (Floor Plan).'
    );
  }

  // Support Tahap 2 exported schema ({ metadata, ruangan, dinding, pintu, label })
  if ('metadata' in obj) {
    if (!obj.metadata || typeof obj.metadata !== 'object' || Array.isArray(obj.metadata)) {
      throw new Error('Properti "metadata" pada file JSON harus berupa objek.');
    }
    const meta = obj.metadata as Record<string, unknown>;
    if (typeof meta.name !== 'string' || !meta.name.trim()) {
      throw new Error('Properti "metadata.name" wajib diisi pada file JSON denah.');
    }
    const dims =
      meta.dimensionsMeters && typeof meta.dimensionsMeters === 'object'
        ? (meta.dimensionsMeters as Record<string, unknown>)
        : {};

    return normalizeFloorPlan({
      id: typeof meta.id === 'string' && meta.id ? meta.id : `fp-imp-${Date.now()}`,
      code: typeof meta.code === 'string' && meta.code.trim() ? meta.code : 'FP-IMPORT',
      name: meta.name.trim(),
      building: typeof meta.building === 'string' ? meta.building : 'Imported Site',
      level: typeof meta.level === 'string' ? meta.level : 'L1',
      widthMeters: isFiniteNumber(dims.width) && dims.width > 0 ? dims.width : 40,
      heightMeters: isFiniteNumber(dims.height) && dims.height > 0 ? dims.height : 24,
      gridScalePx: isFiniteNumber(meta.gridScalePx) && meta.gridScalePx > 0 ? meta.gridScalePx : 20,
      revision: typeof meta.revision === 'string' ? meta.revision : 'REV-IMP',
      status: meta.status === 'approved' ? 'approved' : 'draft',
      zones: validateZonesArray(obj.ruangan, 'ruangan'),
      walls: validateWallsArray(obj.dinding, 'dinding'),
      doors: validateDoorsArray(obj.pintu, 'pintu'),
      labels: validateLabelsArray(obj.label, 'label'),
    });
  }

  // Fallback: raw FloorPlan object
  if ('zones' in obj) {
    if (typeof obj.name !== 'string' || !obj.name.trim()) {
      throw new Error('Properti "name" wajib diisi pada objek FloorPlan.');
    }
    return normalizeFloorPlan({
      ...(obj as Partial<FloorPlan>),
      id: typeof obj.id === 'string' && obj.id ? obj.id : `fp-imp-${Date.now()}`,
      zones: validateZonesArray(obj.zones, 'zones'),
      walls: validateWallsArray(obj.walls, 'walls'),
      doors: validateDoorsArray(obj.doors, 'doors'),
      labels: validateLabelsArray(obj.labels, 'labels'),
    });
  }

  throw new Error(
    'Struktur JSON denah tidak dikenali. Gunakan file hasil Export JSON dari menu Floor Plan.'
  );
}
