import { defineConfig, devices } from '@playwright/test';

// CHROMIUM_PATH points at a browser that is already installed. CI installs its own.
const executablePath = process.env.CHROMIUM_PATH || undefined;
const chrome = { launchOptions: { executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } };

export default defineConfig({
  testDir: './tests',
  // Generous, because test machines draw the 3D without a graphics card.
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4180' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4180', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 }, ...chrome } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...chrome } },
    // Only in CI, where these browsers can be installed.
    ...(process.env.CI ? [
      { name: 'iphone', use: { ...devices['iPhone 14'] } },
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    ] : []),
  ],
});
