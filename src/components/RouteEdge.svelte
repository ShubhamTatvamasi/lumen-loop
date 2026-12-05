<script lang="ts">
  import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/svelte';
  import type { GhostEdge } from '../game/types';

  let {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
  }: EdgeProps<GhostEdge> = $props();

  let edgePath = $derived(
    getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, curvature: 0.32 })[0],
  );
</script>

<BaseEdge
  {id}
  path={edgePath}
  class="ghost-route"
  style="stroke:#63756f;stroke-width:1.4;stroke-dasharray:3 8;stroke-linecap:round;opacity:.55;pointer-events:none;"
/>
{#if data?.hinted}
  <path d={edgePath} class="hint-route" pointer-events="none" />
{/if}

<style>
  .hint-route {
    fill: none;
    stroke: #d5ffa8;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-dasharray: 2 12;
    opacity: 0.9;
  }

  @media (prefers-reduced-motion: no-preference) {
    .hint-route {
      animation: hint-flow 0.8s linear infinite;
    }
  }

  @keyframes hint-flow {
    to { stroke-dashoffset: -28; }
  }
</style>
