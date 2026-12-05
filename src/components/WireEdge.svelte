<script lang="ts">
  import {
    BaseEdge,
    EdgeReconnectAnchor,
    getBezierPath,
    type EdgeProps,
  } from '@xyflow/svelte';
  import { colorHex } from '../game/colors';
  import type { WireEdge } from '../game/types';

  let {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
    selected,
  }: EdgeProps<WireEdge> = $props();

  let reconnecting = $state(false);
  let edgePath = $derived(
    getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, curvature: 0.32 })[0],
  );
  let color = $derived(colorHex(data?.color));
</script>

{#if !reconnecting}
  <path
    d={edgePath}
    class="wire-glow"
    class:selected
    style:stroke={color}
    pointer-events="none"
  />
  <BaseEdge
    {id}
    path={edgePath}
    style={`stroke:${color};stroke-width:${selected ? 5 : 3.5};stroke-linecap:round;`}
  />
  <path d={edgePath} class="wire-pulse" style:stroke={color} pointer-events="none" />
{/if}

{#if selected}
  <EdgeReconnectAnchor
    bind:reconnecting
    type="source"
    position={{ x: sourceX, y: sourceY }}
    size={32}
    class="reconnect-anchor"
    aria-label="Drag to reconnect the start of this wire"
  >
    <span class="reconnect-dot" style:background={color} style:box-shadow={`0 0 12px ${color}`}></span>
  </EdgeReconnectAnchor>
  <EdgeReconnectAnchor
    bind:reconnecting
    type="target"
    position={{ x: targetX, y: targetY }}
    size={32}
    class="reconnect-anchor"
    aria-label="Drag to reconnect the end of this wire"
  >
    <span class="reconnect-dot" style:background={color} style:box-shadow={`0 0 12px ${color}`}></span>
  </EdgeReconnectAnchor>
{/if}

<style>
  .wire-glow {
    fill: none;
    stroke-width: 13;
    stroke-linecap: round;
    opacity: 0.1;
  }

  .wire-glow.selected {
    stroke-width: 20;
    opacity: 0.2;
  }

  .wire-pulse {
    fill: none;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-dasharray: 1 24;
    opacity: 0.95;
  }

  :global(.reconnect-anchor) {
    display: grid;
    place-items: center;
    border: 2px solid #f3f1e9;
    border-radius: 50%;
    background: #1b2b27;
    cursor: grab;
    pointer-events: all;
  }

  :global(.reconnect-anchor:active) {
    cursor: grabbing;
  }

  .reconnect-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    .wire-pulse {
      animation: current-flow 1.1s linear infinite;
    }
  }

  @keyframes current-flow {
    to { stroke-dashoffset: -25; }
  }
</style>
