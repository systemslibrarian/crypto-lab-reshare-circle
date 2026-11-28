import { expect, test } from '@playwright/test';

test('the group description distinguishes the RFC generator from the one used here', async ({ page }) => {
  await page.goto('.');
  await page.getByText('The fine print (for the cryptographer)').click();
  const group = page.getByText('RFC 3526 group 14 supplies', { exact: false });
  await expect(group).toBeVisible();
  await expect(group).toContainText('specifies generator 2');
  await expect(group).toContainText('This lab uses g = 4');
});
