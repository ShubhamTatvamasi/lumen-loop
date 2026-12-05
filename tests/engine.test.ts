import { describe, expect, it } from 'vitest';
import {
  buildEdges,
  buildNodes,
  canConnect,
  getHint,
  getPowerState,
  getStars,
  keyForRoute,
  maxDegree,
  routeKey,
} from '../src/game/engine';
import { levels, parFor } from '../src/game/levels';
import type { Level } from '../src/game/types';

function solve(level: Level) {
  const active: string[] = [];
  for (const route of level.solution) {
    const result = canConnect(level, active, ...route);
    expect(result, `${level.name}: ${route.join(' → ')}`).toMatchObject({ ok: true });
    if (result.ok) active.push(result.key);
  }
  return active;
}

describe('level data', () => {
  it.each(levels)('level $id has valid unique nodes and routes', (level) => {
    expect(new Set(level.nodes.map((node) => node.id)).size).toBe(level.nodes.length);
    const ids = new Set(level.nodes.map((node) => node.id));
    const routeKeys = level.routes.map(keyForRoute);
    expect(new Set(routeKeys).size).toBe(routeKeys.length);
    for (const route of [...level.routes, ...level.solution]) {
      expect(ids.has(route[0])).toBe(true);
      expect(ids.has(route[1])).toBe(true);
    }
    for (const route of level.solution) expect(routeKeys).toContain(keyForRoute(route));
    for (const node of level.nodes) {
      if (node.kind === 'core' || node.kind === 'beacon') expect(node.color).toBeDefined();
      if (node.kind === 'relay' || node.kind === 'junction') expect(node.color).toBeUndefined();
    }
  });

  it.each(levels)('level $id can be completed by its published solution', (level) => {
    const active = solve(level);
    const state = getPowerState(level, active);
    expect(state.completed).toBe(true);
    expect(state.poweredCount).toBe(level.nodes.length);
    expect(state.poweredBeaconCount).toBe(state.beaconCount);
    expect(active).toHaveLength(parFor(level));
    expect(getStars(active.length, parFor(level))).toBe(3);
  });

  it.each(levels)('level $id builds matching Svelte Flow nodes and edges', (level) => {
    const active = solve(level);
    const { nodes, state } = buildNodes(level, active, null);
    const edges = buildEdges(level, active, state, null);
    expect(nodes).toHaveLength(level.nodes.length);
    expect(edges).toHaveLength(level.routes.length);
    expect(edges.filter((edge) => edge.type === 'wire')).toHaveLength(active.length);
    expect(edges.filter((edge) => edge.type === 'route')).toHaveLength(level.routes.length - active.length);
    for (const edge of edges) {
      if (edge.type === 'route') expect(edge.domAttributes?.['aria-hidden']).toBe(true);
      if (edge.type === 'wire') expect(edge.ariaLabel).toContain('Activate to remove');
    }
  });
});

describe('connection rules', () => {
  const level = levels[1];

  it('normalizes undirected route keys', () => {
    expect(routeKey('b', 'a')).toBe('a~b');
    expect(canConnect(level, [], 'm1', 'mc')).toMatchObject({ ok: true, key: 'm1~mc' });
  });

  it('rejects routes that are not on the board', () => {
    expect(canConnect(level, [], 'mc', 'mb')).toMatchObject({ ok: false });
  });

  it('prevents different colors from mixing', () => {
    const active = ['m1~mc', 'g1~g2', 'g1~gc'];
    const result = canConnect(level, active, 'm1', 'g2');
    expect(result.ok).toBe(false);
  });

  it('enforces core, beacon, relay, and junction capacities', () => {
    expect(maxDegree('core')).toBe(1);
    expect(maxDegree('beacon')).toBe(1);
    expect(maxDegree('relay')).toBe(2);
    expect(maxDegree('junction')).toBe(3);
    expect(canConnect(level, ['m1~mc'], 'mc', 'g1').ok).toBe(false);
  });

  it('rejects cycles', () => {
    const triangle: Level = {
      ...levels[0],
      nodes: [
        { id: 'a', kind: 'junction', x: 0, y: 0 },
        { id: 'b', kind: 'junction', x: 100, y: 0 },
        { id: 'c', kind: 'junction', x: 50, y: 100 },
      ],
      routes: [['a', 'b'], ['b', 'c'], ['a', 'c']],
      solution: [],
    };
    expect(canConnect(triangle, ['a~b', 'b~c'], 'a', 'c')).toMatchObject({
      ok: false,
      reason: expect.stringContaining('loop'),
    });
  });

  it('offers a playable next hint', () => {
    const key = getHint(levels[0], []);
    expect(key).toBe('c~r1');
    expect(key && canConnect(levels[0], [], ...key.split('~') as [string, string]).ok).toBe(true);
  });
});

describe('power propagation and scoring', () => {
  it('does not complete until every node is powered', () => {
    const level = levels[0];
    expect(getPowerState(level, []).completed).toBe(false);
    expect(getPowerState(level, ['c~r1']).powers.r1).toBe('mint');
    expect(getPowerState(level, ['c~r1']).powers.b).toBeNull();
    expect(getPowerState(level, ['c~r1', 'b~r1']).completed).toBe(true);
  });

  it('awards three stars at par, two near par, and one otherwise', () => {
    expect(getStars(8, 8)).toBe(3);
    expect(getStars(10, 8)).toBe(2);
    expect(getStars(11, 8)).toBe(1);
  });
});
