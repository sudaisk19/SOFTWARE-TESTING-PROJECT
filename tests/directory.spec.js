const { test, expect } = require('@playwright/test');
const DirectoryPage = require('../pages/DirectoryPage');

test.describe('Directory Module', () => {
  test('TC029 - Directory search by name returns matching results [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const dp = new DirectoryPage(page);

    await dp.searchByName('Paul', { withSuggestion: true });
    const count = await dp.cards.count();
    expect(count).toBeGreaterThanOrEqual(1);
    await expect(dp.cards.first()).toContainText(/Paul/i);
  });

  test('TC030 - Directory search with non-existent name shows empty state [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const dp = new DirectoryPage(page);

    await dp.searchByName('ZZNOTEXIST999', { withSuggestion: false });
    await expect(dp.noRecordsMsg.first()).toBeVisible();
    await expect(dp.cards).toHaveCount(0);
  });
});
