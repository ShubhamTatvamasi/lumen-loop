<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { SvelteFlowProvider, type Connection, type IsValidConnection } from '@xyflow/svelte';
  import {
    ArrowRight,
    Cable,
    Check,
    CircleHelp,
    GitBranch,
    Lightbulb,
    Lock,
    Map as MapIcon,
    MousePointer2,
    Play,
    RotateCcw,
    Sparkles,
    Star,
    Trash2,
    Undo2,
    Volume2,
    VolumeX,
    X,
    Zap,
  } from '@lucide/svelte';
  import FlowBoard from './FlowBoard.svelte';
  import { COLORS } from '../game/colors';
  import {
    buildEdges,
    buildNodes,
    canConnect,
    getHint,
    getStars,
  } from '../game/engine';
  import { levels, parFor } from '../game/levels';
  import { playSound } from '../game/sound';
  import {
    defaultProgress,
    hasSeenIntro,
    loadProgress,
    loadSound,
    markIntroSeen,
    saveProgress,
    saveSound,
  } from '../game/storage';
  import type { CircuitEdge, CircuitNode, Progress } from '../game/types';
  import '../styles/game.css';

  const firstBoard = buildNodes(levels[0], [], null);

  let nodes = $state.raw<CircuitNode[]>(firstBoard.nodes);
  let edges = $state.raw<CircuitEdge[]>(buildEdges(levels[0], [], firstBoard.state, null));
  let power = $state(firstBoard.state);
  let currentIndex = $state(0);
  let activeKeys = $state<string[]>([]);
  let history = $state<string[][]>([]);
  let selectedId = $state<string | null>(null);
  let selectedWireKey = $state<string | null>(null);
  let hintedKey = $state<string | null>(null);
  let hintVisible = $state(false);
  let compact = $state(false);
  let progress = $state<Progress>(defaultProgress());
  let soundOn = $state(true);
  let liveText = $state('Lumen Loop is ready. Select a core to begin.');
  let toast = $state<{ message: string; tone: 'info' | 'error' | 'success'; visible: boolean }>({
    message: '',
    tone: 'info',
    visible: false,
  });

  let helpDialog: HTMLDialogElement;
  let atlasDialog: HTMLDialogElement;
  let winDialog: HTMLDialogElement;
  let toastTimer: ReturnType<typeof setTimeout>;
  let winTimer: ReturnType<typeof setTimeout>;
  let introTimer: ReturnType<typeof setTimeout>;

  let level = $derived(levels[currentIndex]);
  let par = $derived(parFor(level));
  let selectedNode = $derived(level.nodes.find((node) => node.id === selectedId) ?? null);
  let completionStars = $derived(getStars(activeKeys.length, par));
  let totalStars = $derived(Object.values(progress.stars).reduce((sum, stars) => sum + stars, 0));
  let isFinal = $derived(currentIndex === levels.length - 1);
  let validNeighbors = $derived.by(() => {
    if (!selectedId) return [];
    return level.routes.flatMap((route) => {
      const neighborId = route[0] === selectedId ? route[1] : route[1] === selectedId ? route[0] : null;
      if (!neighborId || !canConnect(level, activeKeys, selectedId, neighborId).ok) return [];
      const neighbor = level.nodes.find((node) => node.id === neighborId);
      return neighbor ? [neighbor] : [];
    });
  });

  const pad = (value: number) => String(value).padStart(2, '0');

  function syncBoard() {
    const board = buildNodes(level, activeKeys, selectedId, compact);
    nodes = board.nodes;
    power = board.state;
    edges = buildEdges(level, activeKeys, power, hintedKey, selectedWireKey);
  }

  function showToast(message: string, tone: 'info' | 'error' | 'success' = 'info') {
    clearTimeout(toastTimer);
    toast = { message, tone, visible: true };
    liveText = message;
    toastTimer = setTimeout(() => {
      toast = { ...toast, visible: false };
    }, 3200);
  }

  function openHelp() {
    if (!helpDialog.open) helpDialog.showModal();
  }

  function closeHelp() {
    markIntroSeen();
    helpDialog.close();
  }

  function openAtlas() {
    if (!atlasDialog.open) atlasDialog.showModal();
  }

  function clearSelection() {
    if (!selectedId && !selectedWireKey) return;
    selectedId = null;
    selectedWireKey = null;
    syncBoard();
  }

  function selectNode(id: string) {
    selectedId = id;
    selectedWireKey = null;
    syncBoard();
    const node = level.nodes.find((member) => member.id === id);
    liveText = `${node?.label ?? id} selected. Choose one of its available neighbors.`;
    playSound('select', soundOn);
  }

  function activateNode(id: string) {
    if (power.completed) return;
    if (!selectedId) {
      selectNode(id);
      return;
    }
    if (selectedId === id) {
      clearSelection();
      liveText = 'Selection cleared.';
      return;
    }
    attemptConnect(selectedId, id);
  }

  function handleNodeClick({ node, event }: { node: CircuitNode; event: MouseEvent | TouchEvent }) {
    if (event.target instanceof Element && event.target.closest('.svelte-flow__handle')) return;
    activateNode(node.id);
  }

  async function handleNodeKeyboardSelect(id: string) {
    const isNewSelection = selectedId === null;
    activateNode(id);
    if (isNewSelection && selectedId === id) {
      await tick();
      const firstNeighbor = document.querySelector<HTMLButtonElement>('.neighbor-buttons button');
      firstNeighbor?.focus();
    }
  }

  function attemptConnect(a: string, b: string) {
    if (power.completed) return;
    const result = canConnect(level, activeKeys, a, b);
    if (!result.ok) {
      showToast(result.reason, 'error');
      playSound('error', soundOn);
      return;
    }
    commit([...activeKeys, result.key], 'connect');
  }

  function commit(next: string[], sound: 'connect' | 'remove') {
    if (power.completed) return;
    history = [...history, [...activeKeys]];
    activeKeys = next;
    selectedId = null;
    selectedWireKey = null;
    hintedKey = null;
    syncBoard();
    playSound(sound, soundOn);
    liveText = `${power.poweredCount} of ${level.nodes.length} nodes powered. ${activeKeys.length} wires placed.`;
    if (power.completed) handleComplete();
  }

  function handleComplete() {
    const stars = getStars(activeKeys.length, par);
    const id = String(level.id);
    const previousBest = progress.best[id];
    progress = {
      ...progress,
      unlocked: Math.min(levels.length, Math.max(progress.unlocked, level.id + 1)),
      lastLevel: Math.min(levels.length, level.id + 1),
      stars: { ...progress.stars, [id]: Math.max(progress.stars[id] ?? 0, stars) },
      best: { ...progress.best, [id]: previousBest ? Math.min(previousBest, activeKeys.length) : activeKeys.length },
    };
    saveProgress(progress);
    hintVisible = false;
    playSound('win', soundOn);
    liveText = `Circuit complete with ${stars} stars in ${activeKeys.length} wires.`;
    clearTimeout(winTimer);
    winTimer = setTimeout(() => {
      if (!winDialog.open) winDialog.showModal();
    }, 550);
  }

  function selectWire(routeKey: string) {
    if (power.completed) return;
    selectedWireKey = routeKey;
    selectedId = null;
    syncBoard();
    liveText = 'Wire selected. Use Remove wire to delete it, or tap the board to cancel.';
    playSound('select', soundOn);
  }

  function handleEdgeClick({ edge }: { edge: CircuitEdge; event: MouseEvent }) {
    if (edge.type === 'wire') selectWire(edge.data.routeKey);
  }

  async function handleWireKeyboardSelect(routeKey: string) {
    selectWire(routeKey);
    await tick();
    document.querySelector<HTMLButtonElement>('.remove-wire')?.focus();
  }

  function removeSelectedWire() {
    if (!selectedWireKey) return;
    commit(activeKeys.filter((key) => key !== selectedWireKey), 'remove');
    showToast('Wire removed. The current has been recalculated.');
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    clearTimeout(winTimer);
    if (winDialog.open) winDialog.close();
    history = history.slice(0, -1);
    activeKeys = previous;
    selectedId = null;
    selectedWireKey = null;
    hintedKey = null;
    syncBoard();
    playSound('remove', soundOn);
    showToast('One step back.');
  }

  function resetBoard() {
    if (!activeKeys.length) return;
    clearTimeout(winTimer);
    if (winDialog.open) winDialog.close();
    history = [...history, [...activeKeys]];
    activeKeys = [];
    selectedId = null;
    selectedWireKey = null;
    hintedKey = null;
    syncBoard();
    playSound('remove', soundOn);
    showToast('Board cleared. A fresh start.');
  }

  function replay() {
    clearTimeout(winTimer);
    winDialog.close();
    activeKeys = [];
    history = [];
    selectedId = null;
    selectedWireKey = null;
    hintedKey = null;
    hintVisible = false;
    syncBoard();
  }

  function selectLevel(index: number) {
    if (index + 1 > progress.unlocked) return;
    clearTimeout(winTimer);
    if (atlasDialog.open) atlasDialog.close();
    if (winDialog.open) winDialog.close();
    currentIndex = index;
    activeKeys = [];
    history = [];
    selectedId = null;
    selectedWireKey = null;
    hintedKey = null;
    hintVisible = false;
    progress = { ...progress, lastLevel: index + 1 };
    saveProgress(progress);
    syncBoard();
    showToast(`Circuit ${pad(level.id)} · ${level.name}`);
  }

  function nextLevel() {
    if (isFinal) {
      winDialog.close();
      openAtlas();
      return;
    }
    selectLevel(currentIndex + 1);
  }

  function requestHint() {
    hintVisible = true;
    hintedKey = getHint(level, activeKeys);
    syncBoard();
    playSound('select', soundOn);
    showToast(
      hintedKey ? 'A useful next route is pulsing on the board.' : level.hint,
      'info',
    );
  }

  function toggleSound() {
    soundOn = !soundOn;
    saveSound(soundOn);
    if (soundOn) playSound('select', true);
    showToast(soundOn ? 'Sound on.' : 'Sound off.');
  }

  const isValidConnection: IsValidConnection<CircuitEdge> = (connection) =>
    canConnect(level, activeKeys, connection.source, connection.target).ok;

  function handleConnect(connection: Connection) {
    attemptConnect(connection.source, connection.target);
  }

  onMount(() => {
    const media = window.matchMedia('(max-width: 700px)');
    compact = media.matches;
    progress = loadProgress(levels.length);
    soundOn = loadSound();
    currentIndex = progress.lastLevel - 1;
    syncBoard();

    const handleMedia = (event: MediaQueryListEvent) => {
      compact = event.matches;
      syncBoard();
    };
    const handleKeyboard = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const target = event.target as HTMLElement | null;
      if (target?.matches('input, textarea, select, [contenteditable="true"]')) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        undo();
      } else if (event.key.toLowerCase() === 'r') {
        resetBoard();
      } else if (event.key.toLowerCase() === 'h') {
        openHelp();
      } else if (event.key === 'Escape') {
        clearSelection();
      }
    };

    media.addEventListener('change', handleMedia);
    window.addEventListener('keydown', handleKeyboard);
    if (!hasSeenIntro()) introTimer = setTimeout(openHelp, 700);

    return () => {
      media.removeEventListener('change', handleMedia);
      window.removeEventListener('keydown', handleKeyboard);
      clearTimeout(toastTimer);
      clearTimeout(winTimer);
      clearTimeout(introTimer);
    };
  });
</script>

<div class="game-shell">
  <header class="topbar">
    <a class="brand" href={import.meta.env.BASE_URL}>
      <svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="currentColor" />
        <path d="M11 27V14a5 5 0 0 1 5-5h2M11 20h8a5 5 0 0 0 5-5v-2M11 20h8a5 5 0 0 1 5 5v2" fill="none" stroke="#b9f878" stroke-width="3" stroke-linecap="round" />
        <circle cx="30" cy="13" r="3" fill="#ffd166" />
        <circle cx="30" cy="27" r="3" fill="#82aaff" />
      </svg>
      <span class="brand-type">LUMEN<span>LOOP</span></span>
    </a>

    <span class="header-caption">A GAME OF BRIGHT CONNECTIONS</span>

    <nav class="header-actions" aria-label="Game options">
      <span class="star-total" title="Total stars earned"><Star size={14} fill="currentColor" /> {totalStars}<span>/{levels.length * 3}</span></span>
      <button class="text-button atlas-button" onclick={openAtlas}><MapIcon size={17} /><span>Atlas</span></button>
      <button class="icon-button" onclick={toggleSound} aria-label={soundOn ? 'Mute sound' : 'Enable sound'} title={soundOn ? 'Mute sound' : 'Enable sound'}>
        {#if soundOn}<Volume2 size={19} />{:else}<VolumeX size={19} />{/if}
      </button>
      <button class="icon-button" onclick={openHelp} aria-label="How to play" title="How to play (H)"><CircleHelp size={20} /></button>
    </nav>
  </header>

  <main class="game-layout">
    <aside class="side-panel">
      <div class="level-kicker"><span>CIRCUIT {pad(level.id)}</span><span>{pad(levels.length)} TOTAL</span></div>
      <h1>{level.name}</h1>
      <p class="level-eyebrow">{level.eyebrow}</p>
      <p class="level-description">{level.description}</p>

      <div class="objective-card">
        <div class="objective-heading"><Zap size={17} /><span>Light the whole constellation</span></div>
        <div
          class="power-track"
          role="progressbar"
          aria-label="Nodes powered"
          aria-valuemin={0}
          aria-valuemax={level.nodes.length}
          aria-valuenow={power.poweredCount}
          aria-valuetext={`${power.poweredCount} of ${level.nodes.length} nodes powered`}
        >
          <span style:width={`${(power.poweredCount / level.nodes.length) * 100}%`}></span>
        </div>
        <div class="objective-meta"><span>{power.poweredCount} / {level.nodes.length} nodes lit</span><span>{power.poweredBeaconCount} / {power.beaconCount} beacons</span></div>
      </div>

      <div class="level-stats">
        <div><span class="stat-label">WIRES</span><strong>{activeKeys.length}<small> / {par} par</small></strong></div>
        <div><span class="stat-label">BEST</span><strong>{progress.best[String(level.id)] ?? '—'}<small>{progress.best[String(level.id)] ? ' wires' : ''}</small></strong></div>
      </div>

      {#if hintVisible}
        <div class="hint-card"><Lightbulb size={18} /><p>{level.hint}</p></div>
      {/if}

      <div class="node-legend" aria-label="Node types">
        <span><i class="legend-core"></i> Core</span>
        <span><i class="legend-relay"></i> Relay</span>
        <span><GitBranch size={14} /> Split</span>
      </div>

      <div class="side-spacer"></div>
      <div class="side-controls">
        <button class="secondary-button" onclick={undo} disabled={!history.length}><Undo2 size={17} /> Undo <kbd>⌘Z</kbd></button>
        <button class="secondary-button" onclick={resetBoard} disabled={!activeKeys.length}><RotateCcw size={16} /> Reset <kbd>R</kbd></button>
        <button class="hint-button" onclick={requestHint}><Lightbulb size={17} /> Give me a hint</button>
      </div>
      <p class="par-note"><Star size={12} /> Solve at par for three stars. No timers, no pressure.</p>
    </aside>

    <section class="play-column" aria-label="Circuit puzzle">
      <div class="mobile-level-heading">
        <div><span>CIRCUIT {pad(level.id)} · {level.eyebrow}</span><h1>{level.name}</h1></div>
        <strong>{activeKeys.length}<small> / {par} wires</small></strong>
      </div>

      <div class="board-card">
        <div class="board-topline">
          <span class="live-badge"><i></i> LIVE CIRCUIT</span>
          <span class="board-power">{power.poweredCount}<span> / {level.nodes.length} NODES LIT</span></span>
        </div>

        <div class="canvas-wrap">
          <SvelteFlowProvider>
            <FlowBoard
              bind:nodes
              bind:edges
              levelId={level.id}
              {compact}
              onNodeClick={handleNodeClick}
              onNodeSelect={handleNodeKeyboardSelect}
              onEdgeClick={handleEdgeClick}
              onEdgeSelect={handleWireKeyboardSelect}
              onPaneClick={clearSelection}
              onConnect={handleConnect}
              {isValidConnection}
            />
          </SvelteFlowProvider>

          {#if toast.visible}
            <div class="game-toast {toast.tone}" role="status">
              {#if toast.tone === 'error'}<X size={16} />{:else if toast.tone === 'success'}<Check size={16} />{:else}<Sparkles size={16} />{/if}
              <span>{toast.message}</span>
            </div>
          {/if}

          {#if selectedNode && !power.completed}
            <div class="selection-tray">
              <div class="tray-heading">
                <span><MousePointer2 size={15} /> Connect <strong>{selectedNode.label}</strong> to…</span>
                <button onclick={clearSelection} aria-label="Cancel node selection"><X size={16} /></button>
              </div>
              {#if validNeighbors.length}
                <div class="neighbor-buttons">
                  {#each validNeighbors as neighbor}
                    <button onclick={() => attemptConnect(selectedNode.id, neighbor.id)}>
                      <i style:background={neighbor.color ? COLORS[neighbor.color].hex : '#91a39f'}></i>
                      {neighbor.label}{#if neighbor.kind === 'beacon'}<small>{neighbor.id.toUpperCase()}</small>{/if}<ArrowRight size={14} />
                    </button>
                  {/each}
                </div>
              {:else}
                <p class="empty-neighbors">No valid free neighbors. Choose another node or undo a wire.</p>
              {/if}
            </div>
          {:else if selectedWireKey && !power.completed}
            <div class="selection-tray wire-tray">
              <span><Cable size={17} /> Wire selected</span>
              <button class="remove-wire" onclick={removeSelectedWire}><Trash2 size={15} /> Remove wire</button>
              <button class="tray-cancel" onclick={clearSelection} aria-label="Cancel wire selection"><X size={16} /></button>
            </div>
          {/if}
        </div>

        <div class="board-footer">
          <span><MousePointer2 size={15} /> Tap two nodes <i>or</i> drag between sockets</span>
          <span class="wire-edit-note"><Cable size={15} /> Tap a live wire to edit</span>
        </div>
      </div>

      <div class="mobile-controls" aria-label="Puzzle controls">
        <button onclick={undo} disabled={!history.length}><Undo2 size={18} /><span>Undo</span></button>
        <button onclick={resetBoard} disabled={!activeKeys.length}><RotateCcw size={17} /><span>Reset</span></button>
        <button class="mobile-hint" onclick={requestHint}><Lightbulb size={18} /><span>Hint</span></button>
        <button onclick={openAtlas}><MapIcon size={18} /><span>Atlas</span></button>
      </div>

      {#if hintVisible}
        <div class="mobile-hint-card"><Lightbulb size={17} /><p>{level.hint}</p><button onclick={() => hintVisible = false} aria-label="Dismiss hint"><X size={15} /></button></div>
      {/if}
    </section>
  </main>

  <footer class="page-footer">
    <span>Made of nodes, not noise.</span>
    <span>Small circuits. Bright ideas.</span>
  </footer>
</div>

<div class="sr-only" aria-live="polite">{liveText}</div>

<dialog bind:this={helpDialog} class="game-dialog help-dialog" onclose={markIntroSeen} onclick={(event) => event.target === event.currentTarget && closeHelp()}>
  <div class="dialog-inner">
    <button class="dialog-close" onclick={closeHelp} aria-label="Close instructions"><X size={20} /></button>
    <span class="dialog-kicker"><Sparkles size={15} /> A QUICK FIELD GUIDE</span>
    <h2>Make a little light.</h2>
    <p class="dialog-intro">Restore each constellation by carrying color from every core to its matching beacons.</p>

    <ol class="how-list">
      <li><span class="how-number">01</span><div><strong>Connect the dots</strong><p>Tap two nodes, or drag from one socket to another. Follow the faint dashed routes.</p></div></li>
      <li><span class="how-number">02</span><div><strong>Keep currents separate</strong><p>Different colors cannot mix, cores and beacons take one wire, and closed loops are not allowed.</p></div></li>
      <li><span class="how-number">03</span><div><strong>Light every node</strong><p>Every relay and splitter must join a circuit. The number on a node shows its used and total sockets.</p></div></li>
    </ol>

    <div class="guide-symbols">
      <span><i class="guide-core"></i><strong>Core</strong> makes light</span>
      <span><i class="guide-relay"></i><strong>Relay</strong> carries it</span>
      <span><GitBranch size={20} /><strong>Split</strong> branches it</span>
    </div>

    <button class="primary-button" onclick={closeHelp}><Play size={17} fill="currentColor" /> Let's glow <ArrowRight size={17} /></button>
    <p class="dialog-footnote">Tip: tap a live wire to remove it. Undo and reset are always free.</p>
  </div>
</dialog>

<dialog bind:this={atlasDialog} class="game-dialog atlas-dialog" onclick={(event) => event.target === event.currentTarget && atlasDialog.close()}>
  <div class="dialog-inner">
    <button class="dialog-close" onclick={() => atlasDialog.close()} aria-label="Close level atlas"><X size={20} /></button>
    <span class="dialog-kicker"><MapIcon size={15} /> YOUR CONSTELLATION</span>
    <h2>Circuit atlas</h2>
    <div class="atlas-progress"><span>{Object.keys(progress.stars).length} of {levels.length} restored</span><strong><Star size={15} fill="currentColor" /> {totalStars} / {levels.length * 3}</strong></div>

    <div class="atlas-grid">
      {#each levels as levelItem, index}
        {@const locked = levelItem.id > progress.unlocked}
        {@const earned = progress.stars[String(levelItem.id)] ?? 0}
        <button
          class="atlas-level"
          class:locked
          class:current={currentIndex === index}
          disabled={locked}
          onclick={() => selectLevel(index)}
          aria-label={locked ? `Circuit ${levelItem.id}, locked` : `Play circuit ${levelItem.id}, ${levelItem.name}, ${earned} stars`}
        >
          <span class="atlas-number">{locked ? '—' : pad(levelItem.id)}</span>
          <span class="atlas-name">{levelItem.name}</span>
          <span class="atlas-eyebrow">{locked ? 'Complete the previous circuit' : levelItem.eyebrow}</span>
          <span class="atlas-stars">
            {#if locked}
              <Lock size={15} />
            {:else}
              {#each [0, 1, 2] as star}<Star size={13} fill={star < earned ? 'currentColor' : 'none'} class={star < earned ? 'earned' : ''} />{/each}
            {/if}
          </span>
          {#if currentIndex === index && !locked}<span class="current-dot">CURRENT</span>{/if}
        </button>
      {/each}
    </div>
    <p class="dialog-footnote">Finish a circuit to unlock the next. Your best scores are saved on this device.</p>
  </div>
</dialog>

<dialog bind:this={winDialog} class="game-dialog win-dialog" onclick={(event) => event.target === event.currentTarget && winDialog.close()}>
  <div class="dialog-inner">
    <div class="win-orbit" aria-hidden="true"><span></span><Zap size={34} fill="currentColor" /></div>
    <span class="dialog-kicker">CONSTELLATION RESTORED</span>
    <h2>{isFinal ? 'You lit them all.' : 'Beautifully connected.'}</h2>
    <p class="dialog-intro">{isFinal ? 'Every circuit in the atlas is glowing. The night is yours again.' : `${level.name} is glowing again. Clean lines, bright ideas.`}</p>

    <div class="win-stars" aria-label={`${completionStars} stars earned`}>
      {#each [0, 1, 2] as star}
        <Star size={35} fill={star < completionStars ? 'currentColor' : 'none'} class={star < completionStars ? 'earned' : ''} />
      {/each}
    </div>
    <div class="win-stats"><span><strong>{activeKeys.length}</strong> wires used</span><i></i><span><strong>{par}</strong> par</span><i></i><span><strong>{progress.best[String(level.id)]}</strong> best</span></div>

    <div class="win-actions">
      <button class="secondary-button" onclick={replay}><RotateCcw size={16} /> Replay</button>
      <button class="primary-button" onclick={nextLevel}>{isFinal ? 'View atlas' : 'Next circuit'} <ArrowRight size={17} /></button>
    </div>
    {#if !isFinal}<p class="dialog-footnote">Circuit {pad(level.id + 1)} unlocked · {levels[currentIndex + 1].name}</p>{/if}
  </div>
</dialog>
