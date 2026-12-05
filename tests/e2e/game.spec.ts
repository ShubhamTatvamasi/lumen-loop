import { expect, test } from '@playwright/test';

async function startGame(page: import('@playwright/test').Page) {
  await page.goto('./');
  const intro = page.getByRole('button', { name: "Let's glow" });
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

  await page.locator('[data-id="wire:c~r1"]').focus();
  await page.keyboard.press('Enter');
  const removeButton = page.getByRole('button', { name: 'Remove wire' });
  await expect(removeButton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.board-power')).toHaveText(/^1\s*\/\s*3 NODES LIT$/);

  await page.getByRole('group', { name: /^CORE,/ }).focus();
  await page.keyboard.press('Enter');
  await expect(firstNeighbor).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByRole('group', { name: /^R1,/ }).focus();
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
  const hintButton = testInfo.project.name === 'mobile'
    ? page.getByRole('button', { name: 'Hint', exact: true })
    : page.getByRole('button', { name: 'Give me a hint' });
  await expect(hintButton).toBeVisible();
  await hintButton.click();
  await expect(page.getByRole('status')).toHaveText('A useful next route is pulsing on the board.');
  await page.screenshot({ path: testInfo.outputPath('hinted-board.png'), fullPage: true });
});
