import type {
  FloorPlan,
  FloorZone,
  LinkMedium,
  NetworkLink,
  NetworkMap,
  NetworkNode,
  NodeRole,
} from '../types';
import { snapToGridValue } from './floorPlanUtils';

const MAPS_STORAGE_KEY = 'bina-netplan:network-maps:v1';

export const LINK_MEDIUM_META: Record<
  LinkMedium,
  { label: string; defaultTag: string; color: string; dashed: boolean }
> = {
  'lan-utp': {
    label: 'LAN / UTP',
    defaultTag: '1G Cat6A',
    color: '#334155',
    dashed: false,
  },
  fiber: {
    label: 'Fiber',
    defaultTag: '10G SFP+',
    color: '#0369A1',
    dashed: false,
  },
  wifi: {
    label: 'WiFi / Wireless',
    defaultTag: 'WiFi 6',
    color: '#0D9488',
    dashed: true,
  },
};

export function detectRoomForPosition(
  x: number,
  y: number,
  floorPlan?: FloorPlan | null
): FloorZone | null {
  if (!floorPlan) return null;
  // Use center of standard 140x52 device card
  const cx = x + 70;
  const cy = y + 26;
  return (
    floorPlan.zones.find(
      (z) => cx >= z.x && cx <= z.x + z.width && cy >= z.y && cy <= z.y + z.height
    ) ?? null
  );
}

export function attachRoomDetection(
  node: NetworkNode,
  floorPlan?: FloorPlan | null
): NetworkNode {
  const room = detectRoomForPosition(node.x, node.y, floorPlan);
  return {
    ...node,
    roomId: room?.id,
    roomName: room ? `${room.code} · ${room.name}` : undefined,
  };
}

export function loadStoredMaps(fallback: NetworkMap[]): NetworkMap[] {
  try {
    const raw = localStorage.getItem(MAPS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return fallback;
    return parsed as NetworkMap[];
  } catch {
    return fallback;
  }
}

export function saveStoredMaps(maps: NetworkMap[]): void {
  try {
    localStorage.setItem(MAPS_STORAGE_KEY, JSON.stringify(maps));
  } catch {
    // Ignore quota errors
  }
}

const ROLE_TIER: Record<NodeRole, number> = {
  isp: 0,
  mikrotik: 1,
  router: 1,
  switch: 2,
  extender: 3,
  ap: 3,
  client: 4,
};

export function computeHierarchicalLayout(
  nodes: NetworkNode[],
  links: NetworkLink[],
  gridPitch = 20,
  snapEnabled = true
): NetworkNode[] {
  if (nodes.length === 0) return nodes;

  const snap = (v: number) => snapToGridValue(v, gridPitch, snapEnabled);
  const tiers: NetworkNode[][] = [[], [], [], [], []];

  for (const node of nodes) {
    const tierIdx = ROLE_TIER[node.role] ?? 4;
    tiers[tierIdx].push(node);
  }

  // Filter to non-empty tiers so there are no awkward empty vertical gaps
  const activeTiers = tiers.filter((t) => t.length > 0);
  const posById = new Map<string, { x: number; y: number }>();

  const cardWidth = 140;
  const horizontalGap = 40;
  const stepX = cardWidth + horizontalGap;
  const centerX = 480;
  const startY = 60;
  const tierStepY = 120;

  activeTiers.forEach((tierNodes, rowIndex) => {
    // Sort by average X of already-positioned connected parents to minimize line crossings
    tierNodes.sort((a, b) => {
      const avgParentX = (nodeId: string) => {
        const parentXs: number[] = [];
        for (const l of links) {
          if (l.targetId === nodeId && posById.has(l.sourceId)) {
            parentXs.push(posById.get(l.sourceId)!.x);
          } else if (l.sourceId === nodeId && posById.has(l.targetId)) {
            parentXs.push(posById.get(l.targetId)!.x);
          }
        }
        if (parentXs.length === 0) return Number.MAX_SAFE_INTEGER;
        return parentXs.reduce((sum, x) => sum + x, 0) / parentXs.length;
      };
      return avgParentX(a.id) - avgParentX(b.id);
    });

    const totalWidth = tierNodes.length * cardWidth + (tierNodes.length - 1) * horizontalGap;
    const startX = Math.max(40, centerX - totalWidth / 2);
    const y = snap(startY + rowIndex * tierStepY);

    tierNodes.forEach((node, colIndex) => {
      const x = snap(startX + colIndex * stepX);
      posById.set(node.id, { x, y });
    });
  });

  return nodes.map((n) => {
    const pos = posById.get(n.id);
    return pos ? { ...n, x: pos.x, y: pos.y } : n;
  });
}
