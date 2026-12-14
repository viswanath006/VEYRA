import { expect, test } from '@playwright/test';

test.describe('VEYRA Phase 9 E2E Regression & Responsiveness', () => {
  test('Scenario A1: Homepage loads cleanly with no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Every Journey Begins With a Better Plan/i })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Public routes and legal pages are directly reachable on refresh', async ({ page }) => {
    for (const route of ['/explore', '/plan', '/about', '/privacy', '/terms', '/login', '/signup']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow on ${route}`).toBe(false);
    }
  });

  test('Protected routes redirect unauthenticated users to /login', async ({ page }) => {
    for (const route of ['/dashboard', '/my-trips', '/profile', '/assistant', '/budget']) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test('Scenario E13: Invalid/revoked shared trip token shows unavailable state', async ({ page }) => {
    await page.route('**/api/v1/shared/trip/**', async (route) => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          message: 'Shared trip link is invalid, expired, or revoked.',
          error: { code: 'NOT_FOUND', detail: 'Not found' },
        }),
      });
    });

    await page.goto('/shared/trip/revoked-token-example');
    await expect(page.getByText(/unavailable|revoked|expired|not found/i)).toBeVisible();
  });
});
