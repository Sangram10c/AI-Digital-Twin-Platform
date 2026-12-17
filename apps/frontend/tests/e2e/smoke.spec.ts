import { test, expect } from '@playwright/test';

test.describe('Phase 01 Foundation & Design System Smoke Tests', () => {
  test('landing page loads with navigation and hero elements', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.getByText('AI Digital Twin').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /Get Started Free/i }).first()).toBeVisible();
  });

  test('features page loads successfully', async ({ page }) => {
    await page.goto('/features');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Everything You Need to Understand/i,
    );
    await expect(page.getByText(/Find Information Faster/i)).toBeVisible();
    await expect(page.getByText(/Ask Questions Naturally/i)).toBeVisible();
  });

  test('login and registration pages render forms', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Sign in to your account/i })).toBeVisible();
    await expect(page.getByPlaceholder('developer@company.com')).toBeVisible();

    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /Create your account/i })).toBeVisible();
  });

  test('signed-out workspace routes require login', async ({ page }) => {
    await page.goto('/workspaces');
    await expect(page).toHaveURL(/\/login\?redirect=%2Fworkspaces/);
  });
  test('documentation alias is public and the knowledge link opens docs', async ({ page }) => {
    await page.goto('/documentation');
    await expect(page.getByPlaceholder(/Search documentation/i)).toBeVisible();
    await page.goto('/');
    await page.getByRole('link', { name: /Explore Knowledge/ }).click();
    await expect(page).toHaveURL(/\/docs$/);
  });
  test('theme toggle switches dark/light class on html element', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Toggle theme', exact: true }).click();
    await expect(html).toHaveClass(/light/);
    await page.reload();
    await expect(html).toHaveClass(/light/);
  });
  test('mobile menu fits narrow screens and opens pricing', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/');
    const menu = page.getByRole('button', { name: 'Toggle navigation' });
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await page.locator('header').getByRole('link', { name: 'Pricing' }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
  });
});
