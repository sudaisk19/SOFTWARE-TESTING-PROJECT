const { test, expect } = require('@playwright/test');
const MyInfoPage = require('../pages/MyInfoPage');
const { getTimestamp } = require('../utils/helpers');

test.describe('My Info Module', () => {
  test('TC026 - Edit personal details and verify saved [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const mi = new MyInfoPage(page);

    await mi.gotoPersonal();
    const chosenNat = await mi.pickSelectAny(mi.nationalitySelect);
    const chosenMar = await mi.pickSelectAny(mi.maritalStatusSelect);
    await mi.saveCurrentSection();

    const toastVisible = await mi.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(mi.toast).toContainText(/Success/i);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(mi.nationalitySelect).toContainText(chosenNat);
    await expect(mi.maritalStatusSelect).toContainText(chosenMar);
  });

  test('TC027 - Edit contact details and verify saved value [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const mi = new MyInfoPage(page);

    await mi.gotoContact();
    const newPhone = `0300${getTimestamp().slice(-7)}`.slice(0, 11);
    await mi.homeTelInput.fill('');
    await mi.homeTelInput.fill(newPhone);
    await mi.saveBtn.first().click();
    await page.waitForLoadState('networkidle');

    const toastVisible = await mi.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(mi.toast).toContainText(/Success/i);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(mi.homeTelInput).toHaveValue(newPhone);
  });

  test('TC028 - Add emergency contact with all fields [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const mi = new MyInfoPage(page);

    await mi.gotoEmergency();
    await mi.addBtn.click();
    await page.waitForLoadState('networkidle');

    const uniqueName = `Emergency Person ${getTimestamp().slice(-5)}`;
    await mi.fillEmergencyContact({
      name: uniqueName,
      relationship: 'Friend',
      homeTelephone: '03009876543',
    });

    const toastVisible = await mi.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(mi.toast).toContainText(/Success/i);
    await expect(mi.emergencyTable.getByText(uniqueName)).toBeVisible();
  });
});
