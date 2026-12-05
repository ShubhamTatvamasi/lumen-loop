import type { Edge, Node } from '@xyflow/svelte';

export type LightColor = 'mint' | 'sky' | 'coral' | 'gold' | 'violet';
export type NodeKind = 'core' | 'relay' | 'junction' | 'beacon';
export type Route = [string, string];

export type LevelNode = {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  color?: LightColor;
  label?: string;
};

export type Level = {
  id: number;
  name: string;
  eyebrow: string;
  description: string;
  hint: string;
  nodes: LevelNode[];
  routes: Route[];
  solution: Route[];
};

export type CircuitNodeData = {
  kind: NodeKind;
  label: string;
  color: LightColor | null;
  power: LightColor | null;
  selected: boolean;
  degree: number;
  maxDegree: number;
};

export type CircuitNode = Node<CircuitNodeData, 'circuit'>;

export type WireEdgeData = {
  routeKey: string;
  color: LightColor | null;
};

export type RouteEdgeData = {
  routeKey: string;
  hinted: boolean;
};

export type WireEdge = Edge<WireEdgeData, 'wire'>;
export type GhostEdge = Edge<RouteEdgeData, 'route'>;
export type CircuitEdge = WireEdge | GhostEdge;

export type PowerState = {
  powers: Record<string, LightColor | null>;
  degrees: Record<string, number>;
  poweredCount: number;
  beaconCount: number;
  poweredBeaconCount: number;
  completed: boolean;
};

export type ConnectionResult =
  | { ok: true; key: string }
  | { ok: false; reason: string };

export type Progress = {
  unlocked: number;
  lastLevel: number;
  stars: Record<string, number>;
  best: Record<string, number>;
};
