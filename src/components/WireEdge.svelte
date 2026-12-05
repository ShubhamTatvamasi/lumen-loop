<script lang="ts">
  import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/svelte';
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

  let edgePath = $derived(
    getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, curvature: 0.32 })[0],
  );
  let color = $derived(colorHex(data?.color));
</script>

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

  @media (prefers-reduced-motion: no-preference) {
    .wire-pulse {
      animation: current-flow 1.1s linear infinite;
    }
  }

  @keyframes current-flow {
    to { stroke-dashoffset: -25; }
  }
</style>
