<script lang="ts">
  import { Handle, Position, type NodeProps } from '@xyflow/svelte';
  import { COLORS, colorHex } from '../game/colors';
  import type { CircuitNode } from '../game/types';

  let { data }: NodeProps<CircuitNode> = $props();

  let displayColor = $derived(data.power ?? data.color);
  let colorName = $derived(displayColor ? COLORS[displayColor].label : 'Unpowered');
  let style = $derived(
    `--node-color:${colorHex(displayColor)};--node-soft:${displayColor ? COLORS[displayColor].soft : '#293934'}`,
  );
</script>

<div
  class="circuit-node kind-{data.kind}"
  class:powered={data.power !== null}
  class:selected={data.selected}
  class:full={data.degree >= data.maxDegree}
  {style}
  aria-hidden="true"
>
  <Handle
    id="in"
    type="target"
    position={Position.Left}
    isConnectable={data.degree < data.maxDegree}
    class="circuit-handle target"
  />

  <div class="node-body">
    <span class="node-aura"></span>
    {#if data.kind === 'core'}
      <svg viewBox="0 0 32 32" class="node-icon" aria-hidden="true">
        <circle cx="16" cy="16" r="5" fill="currentColor" />
        <g stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <path d="M16 3v5M16 24v5M3 16h5M24 16h5M6.8 6.8l3.5 3.5M21.7 21.7l3.5 3.5M25.2 6.8l-3.5 3.5M10.3 21.7l-3.5 3.5" />
        </g>
      </svg>
    {:else if data.kind === 'beacon'}
      <svg viewBox="0 0 32 32" class="node-icon beacon-icon" aria-hidden="true">
        <path d="m16 4 3.4 7 7.6 1.1-5.5 5.4 1.3 7.5-6.8-3.6L9.2 25l1.3-7.5L5 12.1l7.6-1.1L16 4Z" fill="currentColor" />
      </svg>
    {:else if data.kind === 'junction'}
      <svg viewBox="0 0 32 32" class="node-icon" aria-hidden="true">
        <g fill="currentColor"><circle cx="8" cy="16" r="3" /><circle cx="23" cy="8" r="3" /><circle cx="23" cy="24" r="3" /></g>
        <path d="M11 16h4c3 0 3-8 5-8M11 16h4c3 0 3 8 5 8" fill="none" stroke="currentColor" stroke-width="2" />
      </svg>
    {:else}
      <span class="relay-gem"></span>
    {/if}
    <span class="socket-count">{data.degree}/{data.maxDegree}</span>
  </div>

  <Handle
    id="out"
    type="source"
    position={Position.Right}
    isConnectable={data.degree < data.maxDegree}
    class="circuit-handle source"
  />

  <span class="node-label">{data.label}</span>
  {#if data.power || data.color}
    <span class="power-label">{colorName}</span>
  {/if}
</div>

<style>
  .circuit-node {
    width: 76px;
    height: 76px;
    display: grid;
    place-items: center;
    position: relative;
    color: #91a39f;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .node-body {
    width: 54px;
    height: 54px;
    border: 1px solid #50615d;
    border-radius: 19px;
    background: #1b2b27;
    display: grid;
    place-items: center;
    position: relative;
    transition: border-color 160ms ease, background 160ms ease, box-shadow 160ms ease, transform 160ms ease;
  }

  .kind-relay .node-body {
    width: 46px;
    height: 46px;
    border-radius: 15px;
    transform: rotate(45deg);
  }

  .kind-core .node-body {
    width: 68px;
    height: 68px;
    border-radius: 50%;
    color: var(--node-color);
    border: 2px solid var(--node-color);
    background: var(--node-soft);
  }

  .kind-beacon .node-body {
    width: 60px;
    height: 60px;
    border-radius: 50% 50% 50% 18px;
    color: var(--node-color);
    border: 2px dashed var(--node-color);
  }

  .kind-junction .node-body {
    width: 60px;
    height: 60px;
    border-radius: 22px;
  }

  .node-icon {
    width: 31px;
    height: 31px;
    position: relative;
    z-index: 1;
  }

  .beacon-icon {
    width: 28px;
    height: 28px;
    opacity: 0.65;
  }

  .relay-gem {
    width: 10px;
    height: 10px;
    border: 2px solid currentColor;
    border-radius: 3px;
  }

  .kind-relay .relay-gem {
    transform: rotate(-45deg);
  }

  .node-aura {
    position: absolute;
    inset: -9px;
    border: 1px solid transparent;
    border-radius: inherit;
    opacity: 0;
    transition: opacity 160ms ease;
  }

  .powered .node-body {
    color: var(--node-color);
    border: 2px solid var(--node-color);
    background: var(--node-soft);
    box-shadow: 0 0 24px color-mix(in srgb, var(--node-color) 22%, transparent), inset 0 0 16px color-mix(in srgb, var(--node-color) 7%, transparent);
  }

  .powered.kind-beacon .beacon-icon {
    opacity: 1;
    filter: drop-shadow(0 0 6px var(--node-color));
  }

  .powered .node-aura {
    border-color: color-mix(in srgb, var(--node-color) 20%, transparent);
    opacity: 1;
  }

  .selected .node-body {
    transform: scale(1.08);
    box-shadow: 0 0 0 5px #f3f1e9, 0 0 0 7px var(--node-color), 0 0 30px color-mix(in srgb, var(--node-color) 35%, transparent);
  }

  .selected.kind-relay .node-body {
    transform: rotate(45deg) scale(1.08);
  }

  .socket-count {
    position: absolute;
    top: -8px;
    right: -10px;
    min-width: 27px;
    height: 18px;
    padding: 0 4px;
    display: grid;
    place-items: center;
    border-radius: 9px;
    background: #0e1916;
    border: 1px solid #50615d;
    color: #d6ded9;
    font: 700 9px/1 'Manrope Variable', sans-serif;
    letter-spacing: 0.02em;
    transform: rotate(0deg);
    z-index: 2;
  }

  .kind-relay .socket-count {
    transform: rotate(-45deg);
    top: -13px;
    right: -17px;
  }

  .full .socket-count {
    color: var(--node-color);
    border-color: var(--node-color);
  }

  .node-label {
    position: absolute;
    top: calc(100% + 1px);
    left: 50%;
    transform: translateX(-50%);
    color: #c4cfca;
    font: 700 9px/1 'Manrope Variable', sans-serif;
    letter-spacing: 0.13em;
    white-space: nowrap;
  }

  .power-label {
    position: absolute;
    top: calc(100% + 12px);
    left: 50%;
    transform: translateX(-50%);
    color: var(--node-color);
    font: 500 8px/1 'Manrope Variable', sans-serif;
    white-space: nowrap;
  }

  :global(.svelte-flow__handle.circuit-handle) {
    width: 16px;
    height: 16px;
    border: 2px solid #91a39f;
    background: #172521;
    z-index: 5;
    transition: background 150ms ease, border-color 150ms ease, transform 150ms ease;
  }

  :global(.svelte-flow__handle.circuit-handle:hover),
  :global(.svelte-flow__handle.circuit-handle.connectingfrom) {
    background: var(--node-color);
    border-color: #f3f1e9;
    transform: scale(1.25);
  }

  :global(.svelte-flow__handle.circuit-handle.valid) {
    background: #b9f878;
    border-color: #b9f878;
  }

  :global(.svelte-flow__handle.circuit-handle.connectingto:not(.valid)) {
    background: #ff8a76;
    border-color: #ff8a76;
  }

  @media (prefers-reduced-motion: no-preference) {
    .powered.kind-core .node-aura {
      animation: breathe 2.8s ease-in-out infinite;
    }
  }

  @keyframes breathe {
    50% { transform: scale(1.08); opacity: 0.35; }
  }
</style>
