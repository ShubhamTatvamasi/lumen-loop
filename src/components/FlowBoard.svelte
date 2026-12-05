<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    useSvelteFlow,
    type Connection,
    type IsValidConnection,
    type Node,
  } from '@xyflow/svelte';
  import '@xyflow/svelte/style.css';
  import CircuitNodeComponent from './CircuitNode.svelte';
  import WireEdge from './WireEdge.svelte';
  import RouteEdge from './RouteEdge.svelte';
  import { colorHex } from '../game/colors';
  import type { CircuitEdge, CircuitNode, WireEdge as WireEdgeType } from '../game/types';

  let {
    nodes = $bindable(),
    edges = $bindable(),
    levelId,
    compact,
    shortCompact,
    onNodeClick,
    onNodeSelect,
    onEdgeClick,
    onEdgeSelect,
    onPaneClick,
    onConnect,
    onReconnectStart,
    onReconnect,
    onReconnectEnd,
    isValidConnection,
  }: {
    nodes: CircuitNode[];
    edges: CircuitEdge[];
    levelId: number;
    compact: boolean;
    shortCompact: boolean;
    onNodeClick: (payload: { node: CircuitNode; event: MouseEvent | TouchEvent }) => void;
    onNodeSelect: (id: string) => void;
    onEdgeClick: (payload: { edge: CircuitEdge; event: MouseEvent }) => void;
    onEdgeSelect: (routeKey: string) => void;
    onPaneClick: () => void;
    onConnect: (connection: Connection) => void;
    onReconnectStart: (edge: WireEdgeType) => void;
    onReconnect: (oldEdge: WireEdgeType, newConnection: Connection) => void;
    onReconnectEnd: () => void;
    isValidConnection: IsValidConnection<CircuitEdge>;
  } = $props();

  const nodeTypes = { circuit: CircuitNodeComponent };
  const edgeTypes = { wire: WireEdge, route: RouteEdge };
  const nodeOrigin: [number, number] = [0.5, 0.5];
  const proOptions = { hideAttribution: true };
  const { fitView } = useSvelteFlow();
  let reducedMotion = $state(false);
  const nodeInstructions = 'Press enter or space to select this node. Then use the neighbor buttons to make a connection.';
  const ariaLabelConfig = {
    'node.a11yDescription.default': nodeInstructions,
    'node.a11yDescription.keyboardDisabled': nodeInstructions,
    'edge.a11yDescription.default': 'Press enter to select this wire. Use the Remove wire button outside the board to remove it.',
  };

  function minimapColor(node: Node) {
    const data = node.data as CircuitNode['data'];
    return colorHex(data.power ?? data.color);
  }

  function frameBoard(duration = 300) {
    return fitView({
      padding: shortCompact ? 0.06 : compact ? 0.1 : 0.13,
      minZoom: compact ? 0.6 : 0.3,
      maxZoom: compact ? 0.95 : 1.08,
      duration: reducedMotion ? 0 : duration,
    });
  }

  function handleInit() {
    requestAnimationFrame(() => void frameBoard(0));
  }

  function handleKeyboardActivation(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (!(event.target instanceof Element)) return;

    const nodeElement = event.target.closest('.svelte-flow__node');
    const nodeId = nodeElement?.getAttribute('data-id');
    if (nodeId) {
      event.preventDefault();
      event.stopPropagation();
      onNodeSelect(nodeId);
      return;
    }

    const edgeElement = event.target.closest('.svelte-flow__edge');
    const edgeId = edgeElement?.getAttribute('data-id');
    if (edgeId?.startsWith('wire:')) {
      event.preventDefault();
      event.stopPropagation();
      onEdgeSelect(edgeId.slice('wire:'.length));
    }
  }

  function handleReconnectStart(_event: MouseEvent | TouchEvent, edge: CircuitEdge) {
    if (edge.type === 'wire') onReconnectStart(edge);
  }

  function handleReconnect(oldEdge: CircuitEdge, newConnection: Connection) {
    if (oldEdge.type === 'wire') onReconnect(oldEdge, newConnection);
  }

  onMount(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => reducedMotion = media.matches;
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  });

  $effect(() => {
    levelId;
    compact;
    shortCompact;
    const frame = requestAnimationFrame(() => void frameBoard(250));
    return () => cancelAnimationFrame(frame);
  });
</script>

<div class="flow-board" class:compact onkeydowncapture={handleKeyboardActivation}>
  <SvelteFlow
    bind:nodes
    bind:edges
    {nodeTypes}
    {edgeTypes}
    {nodeOrigin}
    {ariaLabelConfig}
    {proOptions}
    colorMode="dark"
    minZoom={0.3}
    maxZoom={1.8}
    nodesDraggable={false}
    nodesConnectable={true}
    elementsSelectable={true}
    edgesFocusable={true}
    elevateNodesOnSelect={false}
    clickConnect={true}
    connectionRadius={compact ? 38 : 28}
    connectionLineStyle="stroke:#d5ffa8;stroke-width:3;stroke-linecap:round;"
    autoPanOnConnect={false}
    panOnDrag={true}
    paneDragThreshold={4}
    panOnScroll={false}
    zoomOnScroll={!compact}
    zoomOnPinch={true}
    zoomOnDoubleClick={false}
    deleteKey={[]}
    selectionKey={[]}
    multiSelectionKey={[]}
    preventScrolling={true}
    attributionPosition="bottom-right"
    oninit={handleInit}
    onnodeclick={onNodeClick}
    onedgeclick={onEdgeClick}
    onpaneclick={onPaneClick}
    onconnect={onConnect}
    onreconnectstart={handleReconnectStart}
    onreconnect={handleReconnect}
    onreconnectend={onReconnectEnd}
    {isValidConnection}
  >
    <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} color="#354a43" />
    <Controls position="bottom-left" showLock={false} fitViewOptions={{ padding: shortCompact ? 0.06 : 0.12, minZoom: compact ? 0.6 : 0.3, maxZoom: 1.08, duration: reducedMotion ? 0 : 250 }} />
    <MiniMap
      class="lumen-minimap"
      position="bottom-right"
      pannable={true}
      zoomable={true}
      nodeColor={minimapColor}
      nodeStrokeWidth={0}
      maskColor="rgba(12, 24, 20, .72)"
      bgColor="#14231e"
    />
    <Panel position="top-right" class="viewport-tip">
      {compact ? 'Drag to pan · pinch to zoom' : 'Scroll to zoom · drag to pan'}
    </Panel>
  </SvelteFlow>
</div>

<style>
  .flow-board {
    width: 100%;
    height: 100%;
    position: relative;
    background:
      radial-gradient(circle at 20% 15%, rgba(126, 232, 199, 0.045), transparent 28%),
      radial-gradient(circle at 85% 80%, rgba(130, 170, 255, 0.05), transparent 30%),
      #101c18;
  }

  .flow-board :global(.svelte-flow) {
    background: transparent;
  }

  .flow-board :global(.svelte-flow__renderer) {
    touch-action: none;
  }

  .flow-board :global(.svelte-flow__node) {
    filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.14));
  }

  .flow-board :global(.svelte-flow__node:focus-visible) {
    outline: 2px solid #d5ffa8;
    outline-offset: 7px;
    border-radius: 20px;
  }

  .flow-board :global(.svelte-flow__edge:focus-visible .svelte-flow__edge-path) {
    stroke-width: 6;
    filter: drop-shadow(0 0 5px #f3f1e9);
  }

  .flow-board :global(.svelte-flow__edge.route) {
    pointer-events: none;
  }

  .flow-board :global(.svelte-flow__controls) {
    overflow: hidden;
    border: 1px solid #3c5049;
    border-radius: 12px;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.22);
    margin: 18px;
  }

  .flow-board :global(.svelte-flow__controls-button) {
    width: 34px;
    height: 34px;
    background: #1a2a25;
    color: #d8e2dc;
    border-bottom-color: #3c5049;
  }

  .flow-board :global(.svelte-flow__controls-button:hover) {
    background: #2b4038;
  }

  .flow-board :global(.svelte-flow__controls-button svg) {
    width: 14px;
    height: 14px;
  }

  .flow-board :global(.lumen-minimap) {
    width: 130px !important;
    height: 90px !important;
    border: 1px solid #3c5049;
    border-radius: 12px;
    overflow: hidden;
    margin: 18px;
    opacity: 0.82;
  }

  .flow-board :global(.viewport-tip) {
    margin: 16px;
    padding: 7px 10px;
    border: 1px solid rgba(103, 127, 117, 0.35);
    border-radius: 99px;
    background: rgba(16, 28, 24, 0.72);
    color: #8fa39b;
    font: 600 9px/1 'Manrope Variable', sans-serif;
    letter-spacing: 0.03em;
    pointer-events: none;
    backdrop-filter: blur(8px);
  }

  .flow-board :global(.svelte-flow__attribution) {
    background: transparent;
    padding: 2px 5px;
    opacity: 0.5;
  }

  .flow-board :global(.svelte-flow__attribution a) {
    color: #80958c;
    font-size: 8px;
  }

  .flow-board.compact :global(.lumen-minimap) {
    display: none;
  }

  .flow-board.compact :global(.viewport-tip) {
    margin: 10px;
    font-size: 8px;
  }

  .flow-board.compact :global(.svelte-flow__controls) {
    margin: 10px;
  }
</style>
