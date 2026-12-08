import { expect, test } from '@playwright/test';
import { openPicker } from './helpers.ts';

test.describe('custom nation', () => {
  test('anonymous: create a custom nation unit, recruit across nations, print', async ({ page }, testInfo) => {
    const shot = async (name: string) =>
      testInfo.attach(name, {
        body: await page.screenshot({
          path: `test-results/screenshots/custom-nation-${name}-${testInfo.project.name}.png`,
          fullPage: true,
        }),
        contentType: 'image/png',
      });

    await page.goto('/');
    await openPicker(page);

    const create = page.getByRole('button', { name: 'Create' });
    await page.getByRole('button', { name: /Custom nation/ }).click();
    // Name is required
    await expect(create).toBeDisabled();

    await page.getByLabel('Nation name').fill('Free Company of Ghent');
    const flagField = page.getByLabel('Flag: search emoji or paste an image link');

    // A bad link blocks creation
    await flagField.fill('ftp://nope/flag.png');
    await expect(page.getByText('Use an emoji or a link starting with https://')).toBeVisible();
    await expect(create).toBeDisabled();

    // Typing words searches emoji; the half-typed search isn't a flag yet
    await flagField.fill('flag france');
    await expect(create).toBeDisabled();
    await expect(page.getByRole('option', { name: /🇫🇷/ })).toBeVisible();
    await shot('emoji-search');
    await page.getByRole('option', { name: /🇫🇷/ }).click();
    await expect(flagField).toHaveValue('🇫🇷');
    await expect(create).toBeEnabled();

    // Enter picks the first match
    await flagField.fill('lion');
    await flagField.press('Enter');
    await expect(flagField).toHaveValue('🦁');

    await flagField.fill('zzzqqq');
    await expect(page.getByText(/No emoji match/)).toBeVisible();

    // Quick picks still work
    await page.getByRole('button', { name: 'Use 🦁 as flag' }).click();
    await expect(create).toBeEnabled();

    // The outside-nation rule is hidden for custom nations
    await page.getByRole('button', { name: /Build options/ }).click();
    await expect(page.getByText('Allow one outside-nation soldier')).toBeHidden();
    await page.getByRole('button', { name: 'Close' }).click();

    await shot('picker');
    await create.click();
    await expect(page).toHaveURL(/\/units\/[0-9a-f-]+$/i);

    await expect(page.getByText('Free Company of Ghent')).toBeVisible();
    await expect(page.getByText('Custom: house rules')).toBeVisible();

    // Soldiers from different nations are all recruitable — no outside-nation surcharge
    const soldiersCard = page.locator('.card', { hasText: /^Soldiers/ });
    await soldiersCard.getByRole('button', { name: 'Add Mameluke' }).click(); // Egypt
    await soldiersCard.getByRole('button', { name: 'Add Infantryman' }).click(); // many nations
    await expect(soldiersCard.getByText('Outside-nation recruit')).toHaveCount(0);
    await expect(page.getByText('2 / 7')).toBeVisible();

    // Rename via the inline editor
    await page.getByRole('button', { name: 'Edit custom nation' }).click();
    await page.getByLabel('Nation name').fill('Free Company of Bruges');
    await page.getByRole('button', { name: 'Apply custom nation' }).click();
    await expect(page.getByText('Free Company of Bruges')).toBeVisible();

    await page.getByPlaceholder('The Night Watch').fill('The Lions');
    await shot('builder');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved ✓')).toBeVisible();

    // Reload → custom nation survives (IndexedDB)
    await page.reload();
    await expect(page.getByText('Free Company of Bruges')).toBeVisible();

    // Units list shows the custom nation + house-rules badge
    await page.goto('/');
    const card = page.locator('li.card', { hasText: 'The Lions' });
    await expect(card.getByText('Free Company of Bruges')).toBeVisible();
    await expect(card.getByText('Custom: house rules')).toBeVisible();
    await shot('list');

    // Print view carries the note
    await card.getByRole('button', { name: /Print The Lions/ }).click();
    await expect(page.getByTestId('custom-nation-note')).toContainText('Custom: house rules');
    await shot('print');
  });
});
