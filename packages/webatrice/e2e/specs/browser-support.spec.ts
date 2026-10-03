import { expect, test } from '../fixtures/test';

import { LoginPage } from '../pages';

// Startup capability preflight (public/preflight.js) in a real browser. An init
// script blanks one API before any page script runs, standing in for a browser
// that lacks it; the jsdom spec (src/utils/browserSupport.spec.ts) covers the
// full feature table, the syntax probe and the module check.

const blank = (api: string) => {
  Object.defineProperty(window, api, { value: undefined, configurable: true, writable: true });
};

for (const [api, label] of [
  ['WebSocket', 'WebSockets, used to connect to the server'],
  ['ResizeObserver', 'Resize observers, used to lay out the game board'],
]) {
  test(`a browser without ${api} gets the unsupported screen and never loads the app`, async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') {
        scripts.push(new URL(request.url()).pathname);
      }
    });
    await page.addInitScript(blank, api);

    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.getByRole('main').getByRole('heading', { name: 'Unsupported Browser' })).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveText([label]);
    // The screen is all there is: the app never rendered into the root...
    await expect(page.locator('#root > *')).toHaveCount(1);
    // ...because only the preflight and the module entry were fetched, not the
    // app chunk the entry imports once the preflight passes.
    expect(scripts.filter((path) => !/^\/(env|preflight)\.js$/.test(path))).toEqual([
      expect.stringMatching(/^\/assets\/index-[\w-]+\.js$/),
    ]);
  });
}

test('a page without Web Crypto (plain http://) boots with a password-hashing notice', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window.crypto, 'subtle', { value: undefined, configurable: true });
  });

  const login = new LoginPage(page);
  await login.goto();

  await expect(login.hostPicker).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Some features are unavailable in this browser' }))
    .toContainText('passwords are sent to the server unhashed instead');
});
