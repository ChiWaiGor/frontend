import { test, expect } from '@playwright/test';

test.describe('auth pages', () => {
  test('login page renders', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
  });

  test('login shows validation errors on empty submit', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    await expect(page.getByText('Password is required')).toBeVisible();
  });

  test('register page renders and is reachable from login', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Create one' }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
  });

  test('successful register redirects to login without creating a session', async ({ page }) => {
    // Register returns success only (no tokens); the BFF must not set cookies.
    await page.route('**/api/auth/register', (route) => route.fulfill({ status: 204, body: '' }));

    await page.goto('/register');
    await page.getByLabel('Email').fill('new@example.com');
    await page.getByLabel('Password', { exact: true }).fill('Password1');
    await page.getByLabel('Confirm password').fill('Password1');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  });

  test('forgot password page renders', async ({ page }) => {
    await page.goto('/forgot-password');
    await expect(page.getByLabel('Email')).toBeVisible();
  });
});

test.describe('route protection', () => {
  test('unauthenticated dashboard access redirects to login with next param', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  });

  test('root redirects unauthenticated users to login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('security', () => {
  test('responses include security headers', async ({ request }) => {
    const response = await request.get('/login');
    expect(response.headers()['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
    expect(response.headers()['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(response.headers()['x-powered-by']).toBeUndefined();
  });

  test('login never redirects to an external next target', async ({ page }) => {
    // Stub the BFF login route so the flow succeeds without a backend.
    await page.route('**/api/auth/login', (route) => route.fulfill({ status: 204, body: '' }));

    await page.goto('/login?next=//evil.com');
    await page.getByLabel('Email').fill('user@example.com');
    await page.getByLabel('Password').fill('Password1');
    await page.getByRole('button', { name: 'Sign in' }).click();

    // The sanitized redirect stays on the app origin (the exact page depends
    // on session state; what matters is that we never leave the app).
    const expectedHost = new URL(
      process.env.PLAYWRIGHT_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
    ).host;
    await expect.poll(async () => new URL(page.url()).host, { timeout: 5000 }).toBe(expectedHost);
  });
});
