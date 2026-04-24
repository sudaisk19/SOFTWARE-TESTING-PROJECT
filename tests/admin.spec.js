const { test, expect } = require('@playwright/test');
const AdminPage = require('../pages/AdminPage');
const users = require('../fixtures/users.json');
const { getTimestamp } = require('../utils/helpers');

test.describe('Admin / User Management Module', () => {
  const suffix = getTimestamp().slice(-6);
  const uniqueUser = { ...users.newSystemUser, username: `${users.newSystemUser.username}_${suffix}` };

  test('TC017 - Add system user with ESS role and valid data [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const ap = new AdminPage(page);

    await test.step('Fill and submit Add User form', async () => {
      await ap.fillAddUserForm(uniqueUser);
      await ap.submitSave();
    });

    await test.step('Assert toast + user visible in list', async () => {
      const toastVisible = await ap.toast.isVisible().catch(() => false);
      if (toastVisible) await expect(ap.toast).toContainText(/Success/i);
      await ap.searchByUsername(uniqueUser.username);
      await expect(ap.resultRows.first()).toContainText(uniqueUser.username);
    });
  });

  test('TC018 - Add user rejected for duplicate username [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const ap = new AdminPage(page);

    await ap.fillAddUserForm({
      ...users.newSystemUser,
      username: users.duplicateUsername,
    });
    await ap.submitSave();
    await expect(ap.alreadyExistsMsg.first()).toBeVisible();
  });

  test('TC019 - Add user form rejects all empty fields [Negative]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Negative' });
    const ap = new AdminPage(page);

    await ap.gotoAdd();
    await ap.saveBtn.click();
    await expect(ap.errorMessages.first()).toBeVisible();
    expect(await ap.errorMessages.count()).toBeGreaterThanOrEqual(4);
    await expect(ap.errorMessages.first()).toHaveText('Required');
  });

  test('TC020 - Edit user status from Enabled to Disabled [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const ap = new AdminPage(page);

    const editSuffix = getTimestamp().slice(-6);
    const target = {
      ...users.newSystemUser,
      username: `${users.newSystemUser.username}_edit_${editSuffix}`,
    };
    await ap.fillAddUserForm(target);
    await ap.submitSave();

    await ap.searchByUsername(target.username);
    await ap.editFirstResult();
    await ap.pickSelect(ap.statusSelect, 'Disabled');
    await ap.saveBtn.click();
    await page.waitForLoadState('networkidle');

    const toastVisible = await ap.toast.isVisible().catch(() => false);
    if (toastVisible) await expect(ap.toast).toContainText(/Success/i);

    await ap.searchByUsername(target.username);
    await expect(ap.resultRows.first()).toContainText('Disabled');
  });

  test('TC021 - Delete system user and confirm full removal [Positive]', async ({ page }) => {
    test.info().annotations.push({ type: 'type', description: 'Positive' });
    const ap = new AdminPage(page);

    const delSuffix = getTimestamp().slice(-6);
    const target = {
      ...users.newSystemUser,
      username: `${users.newSystemUser.username}_del_${delSuffix}`,
    };
    await ap.fillAddUserForm(target);
    await ap.submitSave();

    await ap.searchByUsername(target.username);
    await expect(ap.resultRows.first()).toContainText(target.username);
    await ap.deleteFirstSearchResult();

    await ap.searchByUsername(target.username);
    await expect(ap.noRecordsMsg.first()).toBeVisible();
  });
});
