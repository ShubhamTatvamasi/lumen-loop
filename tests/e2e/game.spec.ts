import { expect, test } from '@playwright/test';

async function startGame(page: import('@playwright/test').Page) {
  await page.goto('./');
  const intro = page.getByRole('button', { name: "Let's glow" });
  await expect(page.getByRole('dialog', { name: 'Make a little light.' })).toBeVisible();
  await expect(intro).toBeVisible();
  await intro.click();
  await expect(page.getByRole('heading', { name: 'First light' })).toBeVisible();
}

async function connectFirstWire(page: import('@playwright/test').Page) {
  await page.getByRole('group', { name: /^CORE,/ }).click();
  await page.getByRole('button', { name: 'R1', exact: true }).click();
  await expect(page.locator('.board-power')).toHaveText(/^2\s*\/\s*3 NODES LIT$/);
}

test.beforeEach(async ({ page }) => {
  await startGame(page);
});

test('completes the tutorial and unlocks the next circuit', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.screenshot({ path: testInfo.outputPath('fresh-board.png'), fullPage: true });
  await connectFirstWire(page);
  await page.getByRole('group', { name: /^R1,/ }).click();
  await page.getByRole('group', { name: /^BEACON,/ }).click();

  await expect(page.getByRole('dialog').getByText('Beautifully connected.')).toBeVisible();
  await expect(page.getByLabel('3 stars earned')).toBeVisible();
  await page.getByRole('button', { name: 'Next circuit' }).click();
  await expect(page.getByRole('heading', { name: 'Two of us' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('connects nodes by dragging between Svelte Flow sockets', async ({ page }) => {
  const core = page.getByRole('group', { name: /^CORE,/ });
  const relay = page.getByRole('group', { name: /^R1,/ });
  await core.locator('.svelte-flow__handle.source').dragTo(
    relay.locator('.svelte-flow__handle.target'),
  );
  await expect(page.locator('.board-power')).toHaveText(/^2\s*\/\s*3 NODES LIT$/);
});

test('supports keyboard activation for nodes and wires', async ({ page }) => {
  await page.getByRole('group', { name: /^CORE,/ }).focus();
  await page.keyboard.press('Enter');
  const firstNeighbor = page.locator('.neighbor-buttons button').first();
  await expect(firstNeighbor).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.board-power')).toHaveText(/^2\s*\/\s*3 NODES LIT$/);
  await expect(page.getByRole('group', { name: /^R1,/ })).toBeFocused();

  await page.locator('[data-id="wire:c~r1"]').focus();
  await page.keyboard.press('Enter');
  const removeButton = page.getByRole('button', { name: 'Remove wire' });
  await expect(removeButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.board-power')).toHaveText(/^1\s*\/\s*3 NODES LIT$/);
  await expect(page.getByRole('group', { name: /^CORE,/ })).toBeFocused();

  await page.getByRole('group', { name: /^CORE,/ }).focus();
  await page.keyboard.press('Enter');
  await expect(firstNeighbor).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('group', { name: /^R1,/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(firstNeighbor).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog').getByText('Beautifully connected.')).toBeVisible();
});

test('undo and explicit wire removal recalculate power', async ({ page }) => {
  await connectFirstWire(page);
  await page.getByRole('button', { name: /Undo/ }).first().click();
  await expect(page.locator('.board-power')).toHaveText(/^1\s*\/\s*3 NODES LIT$/);

  await connectFirstWire(page);
  const coreBox = await page.getByRole('group', { name: /^CORE,/ }).boundingBox();
  const relayBox = await page.getByRole('group', { name: /^R1,/ }).boundingBox();
  if (!coreBox || !relayBox) throw new Error('Cannot locate the tutorial wire endpoints');
  await page.mouse.click(
    (coreBox.x + coreBox.width / 2 + relayBox.x + relayBox.width / 2) / 2,
    (coreBox.y + coreBox.height / 2 + relayBox.y + relayBox.height / 2) / 2,
  );
  await page.getByRole('button', { name: 'Remove wire' }).click();
  await expect(page.locator('.board-power')).toHaveText(/^1\s*\/\s*3 NODES LIT$/);
});

test('fits the viewport and keeps touch controls usable', async ({ page }, testInfo) => {
  const dimensions = await page.evaluate(() => ({
    pageWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
    pageHeight: document.documentElement.scrollHeight,
    viewportHeight: window.innerHeight,
  }));
  expect(dimensions.pageWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.pageHeight).toBeLessThanOrEqual(dimensions.viewportHeight);
  const hintButton = testInfo.project.name !== 'desktop'
    ? page.getByRole('button', { name: 'Hint', exact: true })
    : page.getByRole('button', { name: 'Give me a hint' });
  await expect(hintButton).toBeVisible();
  await hintButton.click();
  await expect(page.getByRole('status')).toHaveText('A useful next route is pulsing on the board.');
  await page.screenshot({ path: testInfo.outputPath('hinted-board.png'), fullPage: true });
});

test('awards a lower star rating when extra moves were needed', async ({ page }) => {
  await connectFirstWire(page);
  await page.locator('[data-id="wire:c~r1"]').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Remove wire' }).click();
  await connectFirstWire(page);
  await page.getByRole('group', { name: /^R1,/ }).click();
  await page.getByRole('group', { name: /^BEACON,/ }).click();

  await expect(page.getByLabel('2 stars earned')).toBeVisible();
  await expect(page.locator('.win-stats')).toContainText('3');
  await expect(page.locator('.win-stats')).toContainText('moves');
});

test('drags an existing wire endpoint to reconnect it', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem('lumen-loop:progress:v1', JSON.stringify({
      unlocked: 2,
      lastLevel: 2,
      stars: {},
      best: {},
    }));
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Two of us' })).toBeVisible();

  await page.getByRole('group', { name: /^M1,/ }).click();
  await page.getByRole('button', { name: 'M2', exact: true }).click();
  await expect(page.locator('[data-id="wire:m1~m2"]')).toHaveCount(1);

  await page.locator('[data-id="wire:m1~m2"]').focus();
  await page.keyboard.press('Enter');
  const sourceAnchor = page.locator('.svelte-flow__edgeupdater-source');
  await expect(sourceAnchor).toBeVisible();
  const sourceBox = await sourceAnchor.boundingBox();
  const targetBox = await page.getByRole('group', { name: /^G1,/ })
    .locator('.svelte-flow__handle.source')
    .boundingBox();
  if (!sourceBox || !targetBox) throw new Error('Cannot locate reconnection sockets');
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(sourceBox.x + sourceBox.width / 2 + 6, sourceBox.y + sourceBox.height / 2, { steps: 3 });
  await expect(page.locator('.selection-tray')).toHaveCount(0);
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 12 });
  await page.mouse.up();

  await expect(page.locator('[data-id="wire:g1~m2"]')).toHaveCount(1);
  await expect(page.locator('[data-id="wire:m1~m2"]')).toHaveCount(0);
});

test('supports real touchscreen tapping', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Touchscreen test for the phone project');
  const coreBox = await page.getByRole('group', { name: /^CORE,/ }).boundingBox();
  if (!coreBox) throw new Error('Core is not visible');
  await page.touchscreen.tap(coreBox.x + coreBox.width / 2, coreBox.y + coreBox.height / 2);
  const neighbor = page.getByRole('button', { name: 'R1', exact: true });
  const neighborBox = await neighbor.boundingBox();
  if (!neighborBox) throw new Error('Neighbor is not visible');
  await page.touchscreen.tap(neighborBox.x + neighborBox.width / 2, neighborBox.y + neighborBox.height / 2);
  await expect(page.locator('.board-power')).toHaveText(/^2\s*\/\s*3 NODES LIT$/);
});

test('keeps the final level fully visible in phone landscape', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'landscape', 'Late-level landscape bounds test');
  await page.evaluate(() => {
    localStorage.setItem('lumen-loop:progress:v1', JSON.stringify({
      unlocked: 8,
      lastLevel: 8,
      stars: {},
      best: {},
    }));
  });
  await page.reload();
  await expect(page.locator('.svelte-flow__node')).toHaveCount(22);
  await page.waitForTimeout(400);

  const geometry = await page.evaluate(() => {
    const canvas = document.querySelector('.canvas-wrap')!.getBoundingClientRect();
    const nodes = [...document.querySelectorAll('.svelte-flow__node')].map((node) => {
      const box = node.getBoundingClientRect();
      return { left: box.left, top: box.top, right: box.right, bottom: box.bottom, width: box.width, height: box.height };
    });
    return {
      canvas: { left: canvas.left, top: canvas.top, right: canvas.right, bottom: canvas.bottom },
      nodes,
    };
  });

  for (const node of geometry.nodes) {
    expect(node.left).toBeGreaterThanOrEqual(geometry.canvas.left - 1);
    expect(node.top).toBeGreaterThanOrEqual(geometry.canvas.top - 1);
    expect(node.right).toBeLessThanOrEqual(geometry.canvas.right + 1);
    expect(node.bottom).toBeLessThanOrEqual(geometry.canvas.bottom + 1);
    expect(node.width).toBeGreaterThanOrEqual(38);
    expect(node.height).toBeGreaterThanOrEqual(38);
  }
});

test('preserves new progress when a previously opened tab saves', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Multi-tab regression test');
  const staleTab = await page.context().newPage();
  await staleTab.goto('./');
  await expect(staleTab.getByRole('heading', { name: 'First light' })).toBeVisible();

  await connectFirstWire(page);
  await page.getByRole('group', { name: /^R1,/ }).click();
  await page.getByRole('group', { name: /^BEACON,/ }).click();
  await expect(page.getByRole('dialog', { name: 'Beautifully connected.' })).toBeVisible();

  await staleTab.getByRole('button', { name: 'Atlas', exact: true }).click();
  await staleTab.getByRole('button', { name: /Play circuit 1,/ }).click();
  const saved = await staleTab.evaluate(() => JSON.parse(
    localStorage.getItem('lumen-loop:progress:v1') ?? '{}',
  ));
  expect(saved.unlocked).toBe(2);
  expect(saved.stars['1']).toBe(3);
  expect(saved.best['1']).toBe(2);
  await staleTab.close();
});
