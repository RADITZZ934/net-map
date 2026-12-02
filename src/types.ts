export type RouteId =
  | 'dashboard'
  | 'map-list'
  | 'map-create'
  | 'floor-list'
  | 'floor-create'
  | 'settings';

export type NodeRole =
  | 'isp'
  | 'mikrotik'
  | 'router'
  | 'switch'
  | 'extender'
  | 'ap'
  | 'client';

export type NodeStatus = 'online' | 'warning' | 'offline';

export interface NetworkNode {
  id: string;
  label: string;
  role: NodeRole;
  ip: string;
  vlan: string;
  notes?: string;
  roomId?: string;
  roomName?: string;
  x: number;
  y: number;
  status: NodeStatus;
}

export type LinkMedium = 'lan-utp' | 'fiber' | 'wifi';

export interface NetworkLink {
  id: string;
  sourceId: string;
  targetId: string;
  medium: LinkMedium;
  label: string;
}

export interface NetworkMap {
  id: string;
  code: string;
  name: string;
  site: string;
  floorPlanId: string;
  floorPlanName: string;
  importedFloorPlan?: FloorPlan | null;
  revision: string;
  status: 'published' | 'draft' | 'review';
  updatedBy: string;
  updatedAt: string;
  nodes: NetworkNode[];
  links: NetworkLink[];
}

export type ZoneType = 'server-room' | 'idf-closet' | 'office' | 'corridor' | 'lobby';

export interface FloorZone {
  id: string;
  code: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zoneType: ZoneType;
}

export interface FloorWall {
  id: string;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  wallType: 'concrete' | 'partition';
}

export interface FloorDoor {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  orientation: 'horizontal' | 'vertical';
  swing: 'in' | 'out';
}

export interface FloorLabel {
  id: string;
  text: string;
  subtext?: string;
  x: number;
  y: number;
}

export interface FloorPlan {
  id: string;
  code: string;
  name: string;
  building: string;
  level: string;
  widthMeters: number;
  heightMeters: number;
  gridScalePx: number;
  revision: string;
  status: 'approved' | 'draft';
  updatedAt: string;
  zones: FloorZone[];
  walls: FloorWall[];
  doors: FloorDoor[];
  labels: FloorLabel[];
}

export type SelectedFloorElement =
  | { kind: 'zone'; id: string }
  | { kind: 'wall'; id: string }
  | { kind: 'door'; id: string }
  | { kind: 'label'; id: string }
  | null;

export type SelectedMapElement =
  | { kind: 'node'; id: string }
  | { kind: 'link'; id: string }
  | null;

export interface StudioSettings {
  organizationName: string;
  technicianHandle: string;
  theme: 'light' | 'dark';
  storageDriver: 'local-json' | 'postgres-api';
  backendTarget: 'golang-pg' | 'laravel-pg';
  apiBaseUrl: string;
  gridPitchPx: number;
  snapToGrid: boolean;
  showCoordinates: boolean;
  showDeviceIpOnCanvas: boolean;
  showLinkLabelsOnCanvas: boolean;
  autoSaveDraft: boolean;
}
