# Lumen Loop

A pocket-sized graph puzzle built with **Astro**, **Svelte 5**, and **Svelte Flow 2**. Route colored light through eight handcrafted constellations, power every relay, and connect each core to its matching beacons.

**Production URL:** [shubhamtatvamasi.com/lumen-loop](https://shubhamtatvamasi.com/lumen-loop/)

## Play

- **Tap two nodes** to connect them, or drag between their sockets.
- Follow the faint dashed routes. A node can only use routes printed on the board.
- Different colors cannot share a circuit, and wires cannot form closed loops.
- Cores and beacons have one socket, relays have two, and splitters have three.
- Every node must be powered to finish a circuit.
- Select a live wire, then choose **Remove wire**, or drag either visible endpoint to another socket to reconnect it. Reconnections use the same rules and are undoable.
- Every new wire placement counts as one move. Solve at par for three stars; detours can earn two or one. Undo preserves your move count, while reset starts a fresh attempt.
- Progress and sound preferences stay in local storage. Unlocks, stars, and best scores merge safely across multiple tabs.

The game supports touch, mouse, portrait and short-landscape layouts, pinch/pan/zoom, keyboard shortcuts (`Enter`/`Space` to activate nodes and wires, `Ctrl/Cmd+Z`, `R`, `H`, `Esc`), reduced motion, and semantic neighbor buttons as an alternative to spatial dragging. Decorative routes are hidden from assistive technology, and beacon colors are always written as well as shown.

## Stack

- Astro 7 static output with one client-only Svelte island
- Svelte 5 runes and immutable `$state.raw` graph state
- Svelte Flow 2 custom nodes, custom edges, handles, connection validation, controls, minimap, background, panels, and viewport helpers
- TypeScript, Vitest, and Playwright
- GitHub Actions → GitHub Pages

No backend, account, analytics, or third-party runtime service is required.

## Develop

Requires Node 22.12+ (Node 24 recommended).

```sh
npm ci
npm run dev
```

Astro serves the game at `http://localhost:4321/lumen-loop/` (or the next available port).

## Verify

```sh
npm test          # Pure rules, level data, and every published solution
npm run check     # Astro + Svelte + TypeScript diagnostics
npm run build     # Production static site in dist/
npx playwright install chromium
npm run test:e2e # Desktop and mobile browser smoke tests
```

## Architecture

```text
src/
  components/
    Game.svelte         # Progression, history, dialogs, scoring, accessible controls
    FlowBoard.svelte    # Svelte Flow viewport and interaction adapter
    CircuitNode.svelte  # Core, relay, splitter, and beacon renderer
    WireEdge.svelte     # Live current and draggable reconnection anchors
    RouteEdge.svelte    # Candidate route and hint renderer
  game/
    engine.ts           # Pure graph rules, propagation, hints, scoring, view models
    levels.ts           # Eight puzzles and solver-verified solutions
    colors.ts           # Shared visual color tokens
    sound.ts            # Optional Web Audio feedback
    storage.ts          # Validated, multi-tab-safe local-storage persistence
    types.ts            # Level and Svelte Flow data contracts
  pages/index.astro     # Metadata and static page shell
  styles/               # Responsive game UI and global styles
tests/
  engine.test.ts        # Unit tests and solution replay for every level
  e2e/game.spec.ts      # Desktop, portrait-phone, and landscape-phone checks
```

The authoritative game state is a small array of canonical undirected route keys. Candidate ghost edges and active wires are derived separately for Svelte Flow, so ghost routes never affect degree counts or connectivity. Both pointer and tap connections call the same transactional validator before state changes.

## Deployment

The repository is configured for:

```js
site: 'https://shubhamtatvamasi.com'
base: '/lumen-loop'
```

Every push to `main` runs unit tests, type checks, a production build, and desktop/mobile browser tests before deploying `dist/` to GitHub Pages. Pull requests run the same verification without deploying. Manual dispatches and artifacts can only deploy from `main`.

One-time GitHub setup:

1. Create/use a repository named `lumen-loop`.
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source** to **GitHub Actions**.
4. Push `main` or run the **Test and deploy Lumen Loop** workflow manually.

Do **not** add a `CNAME` file to this project repository. The existing custom domain on the user's main GitHub Pages site maps project sites to `https://shubhamtatvamasi.com/<repository>/`. Astro's explicit `base` keeps all generated assets under `/lumen-loop/`.

## Add a level

Add a `Level` to `src/game/levels.ts` with unique node IDs, candidate `routes`, and one valid `solution`. The test suite automatically checks IDs, route references, solution membership, power propagation, completion, and Svelte Flow view-model counts for every level. Par is the solution length.

## Research notes

The implementation follows the current official guidance for:

- [Svelte Flow quick start and `$state.raw`](https://svelteflow.dev/learn)
- [Custom nodes](https://svelteflow.dev/learn/customization/custom-nodes) and [handles](https://svelteflow.dev/learn/customization/handles)
- [Custom edges](https://svelteflow.dev/learn/customization/custom-edges)
- [Connection validation and click-connect](https://svelteflow.dev/api-reference/svelte-flow)
- [Edge reconnection anchors](https://svelteflow.dev/api-reference/components/edge-reconnect-anchor)
- [Svelte Flow SSR tradeoffs](https://svelteflow.dev/learn/advanced/server-side-rendering) (hence the client-only island)
- [Astro's Svelte integration](https://docs.astro.build/en/guides/integrations-guide/svelte/)
- [Astro deployment to GitHub Pages](https://docs.astro.build/en/guides/deploy/github/)
- [WCAG 2.2 dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)

Svelte Flow's visible attribution is hidden by request. Consider supporting the MIT-licensed project through [Svelte Flow Pro](https://svelteflow.dev/remove-attribution).
