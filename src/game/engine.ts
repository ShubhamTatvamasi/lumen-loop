import type { Position } from '@xyflow/svelte';
import type {
  CircuitEdge,
  CircuitNode,
  ConnectionResult,
  Level,
  LevelNode,
  LightColor,
  NodeKind,
  PowerState,
  Route,
} from './types';

export const routeKey = (a: string, b: string) => [a, b].sort().join('~');
export const keyForRoute = ([a, b]: Route) => routeKey(a, b);
export const routeFromKey = (key: string): Route => key.split('~') as Route;

export const maxDegree = (kind: NodeKind) => {
  if (kind === 'junction') return 3;
  if (kind === 'relay') return 2;
  return 1;
};

function nodeMap(level: Level) {
  return new Map(level.nodes.map((node) => [node.id, node]));
}

function adjacency(level: Level, activeKeys: string[]) {
  const graph = new Map<string, string[]>(level.nodes.map((node) => [node.id, []]));
  for (const key of activeKeys) {
    const [a, b] = routeFromKey(key);
    if (!graph.has(a) || !graph.has(b)) continue;
    graph.get(a)!.push(b);
    graph.get(b)!.push(a);
  }
  return graph;
}

function componentFrom(start: string, graph: Map<string, string[]>) {
  const visited = new Set<string>();
  const queue = [start];
  while (queue.length) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const neighbor of graph.get(current) ?? []) {
      if (!visited.has(neighbor)) queue.push(neighbor);
    }
  }
  return visited;
}

export function getPowerState(level: Level, activeKeys: string[]): PowerState {
  const graph = adjacency(level, activeKeys);
  const nodes = nodeMap(level);
  const powers: Record<string, LightColor | null> = {};
  const degrees: Record<string, number> = {};
  const visited = new Set<string>();

  for (const node of level.nodes) {
    degrees[node.id] = graph.get(node.id)?.length ?? 0;
    if (visited.has(node.id)) continue;
    const component = componentFrom(node.id, graph);
    const cores = [...component]
      .map((id) => nodes.get(id)!)
      .filter((member) => member.kind === 'core');
    const core = cores.length === 1 ? cores[0] : undefined;
    const compatible = core
      ? [...component].every((id) => {
          const member = nodes.get(id)!;
          return member.kind !== 'beacon' || member.color === core.color;
        })
      : false;

    for (const id of component) {
      powers[id] = core && compatible ? core.color! : null;
      visited.add(id);
    }
  }

  const poweredCount = level.nodes.filter((node) => powers[node.id] !== null).length;
  const beacons = level.nodes.filter((node) => node.kind === 'beacon');
  const poweredBeaconCount = beacons.filter((node) => powers[node.id] !== null).length;

  return {
    powers,
    degrees,
    poweredCount,
    beaconCount: beacons.length,
    poweredBeaconCount,
    completed: level.nodes.length > 0 && poweredCount === level.nodes.length,
  };
}

export function canConnect(
  level: Level,
  activeKeys: string[],
  a: string,
  b: string,
): ConnectionResult {
  const nodes = nodeMap(level);
  const first = nodes.get(a);
  const second = nodes.get(b);
  if (!first || !second) return { ok: false, reason: 'Those nodes are not on this board.' };
  if (a === b) return { ok: false, reason: 'A node cannot connect to itself.' };

  const key = routeKey(a, b);
  const candidate = level.routes.some((route) => keyForRoute(route) === key);
  if (!candidate) return { ok: false, reason: 'No faint route connects those nodes.' };
  if (activeKeys.includes(key)) return { ok: false, reason: 'Those nodes are already connected.' };

  const state = getPowerState(level, activeKeys);
  if (state.degrees[a] >= maxDegree(first.kind)) {
    return { ok: false, reason: `${first.label ?? first.id} has no free sockets.` };
  }
  if (state.degrees[b] >= maxDegree(second.kind)) {
    return { ok: false, reason: `${second.label ?? second.id} has no free sockets.` };
  }

  const graph = adjacency(level, activeKeys);
  if (componentFrom(a, graph).has(b)) {
    return { ok: false, reason: 'That would close a loop. Keep every circuit branch open.' };
  }

  const nextGraph = adjacency(level, [...activeKeys, key]);
  const component = componentFrom(a, nextGraph);
  const members = [...component].map((id) => nodes.get(id)!);
  const cores = members.filter((member) => member.kind === 'core');
  if (cores.length > 1) return { ok: false, reason: 'Two cores cannot share one circuit.' };

  const colors = new Set(
    members
      .filter((member) => member.kind === 'core' || member.kind === 'beacon')
      .map((member) => member.color),
  );
  if (colors.size > 1) {
    return { ok: false, reason: 'Different colors would mix. Keep each current in its own circuit.' };
  }

  return { ok: true, key };
}

export function getHint(level: Level, activeKeys: string[]) {
  for (const route of level.solution) {
    const key = keyForRoute(route);
    if (!activeKeys.includes(key) && canConnect(level, activeKeys, ...route).ok) return key;
  }
  return null;
}

export function getStars(moves: number, par: number) {
  if (moves <= par) return 3;
  if (moves <= par + 2) return 2;
  return 1;
}

function defaultLabel(node: LevelNode) {
  if (node.label) return node.label;
  if (node.kind === 'junction') return 'SPLIT';
  return node.id.toUpperCase();
}

export function buildNodes(
  level: Level,
  activeKeys: string[],
  selectedId: string | null,
  compact = false,
  shortCompact = false,
): { nodes: CircuitNode[]; state: PowerState } {
  const state = getPowerState(level, activeKeys);
  const nodes = level.nodes.map((node) => ({
    id: node.id,
    type: 'circuit' as const,
    position: {
      x: compact ? 35 + node.x * (shortCompact ? 0.68 : 0.5) : node.x,
      y: compact ? 45 + node.y * (shortCompact ? 0.42 : 0.66) : node.y,
    },
    data: {
      kind: node.kind,
      label: defaultLabel(node),
      color: node.color ?? null,
      power: state.powers[node.id],
      selected: selectedId === node.id,
      degree: state.degrees[node.id],
      maxDegree: maxDegree(node.kind),
    },
    sourcePosition: 'right' as Position,
    targetPosition: 'left' as Position,
    draggable: false,
    selectable: true,
    focusable: true,
    ariaLabel: `${defaultLabel(node)}, ${state.powers[node.id] ? `${state.powers[node.id]} powered` : node.color ? `${node.color}, unpowered` : 'unpowered'}, ${state.degrees[node.id]} of ${maxDegree(node.kind)} sockets used`,
  }));
  return { nodes, state };
}

export function buildEdges(
  level: Level,
  activeKeys: string[],
  state: PowerState,
  hintedKey: string | null,
  selectedKey: string | null = null,
): CircuitEdge[] {
  const active = new Set(activeKeys);
  return level.routes.map((route) => {
    const [a, b] = route;
    const key = keyForRoute(route);
    const shared = {
      id: key,
      source: a,
      target: b,
      sourceHandle: 'out',
      targetHandle: 'in',
      deletable: false,
    };

    if (active.has(key)) {
      return {
        ...shared,
        id: `wire:${key}`,
        type: 'wire',
        data: { routeKey: key, color: state.powers[a] },
        selectable: true,
        focusable: true,
        interactionWidth: 30,
        selected: selectedKey === key,
        zIndex: 3,
        ariaLabel: `Wire from ${a} to ${b}. Activate to remove.`,
      };
    }

    return {
      ...shared,
      id: `route:${key}`,
      type: 'route',
      data: { routeKey: key, hinted: hintedKey === key },
      selectable: false,
      focusable: false,
      interactionWidth: 0,
      zIndex: 0,
      ariaRole: 'presentation',
      domAttributes: { 'aria-hidden': true },
    };
  });
}
