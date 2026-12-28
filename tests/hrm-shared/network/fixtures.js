/**
 * `test` and `expect` for the faked-network UI suites. Import from here instead of '@playwright/test'.
 *
 * Every test gets `apiGuard` automatically (see api-guard.js).
 *
 *   UI_API_GUARD=report   (default) list the problems on the test as annotations
 *   UI_API_GUARD=strict   fail the test on a call that is not faked or does not exist in the backend
 *
 * To check what a screen sent:
 *   const save = apiGuard.calls.find((c) => c.method === 'POST' && c.path.endsWith('/create/'));
 *   expect(save.payload).toMatchObject({ name: 'Night shift' });
 */
const base = require('@playwright/test');
const { guardApi } = require('./api-guard');

const test = base.test.extend({
  apiGuard: [
    async ({ page }, use, testInfo) => {
      const guard = await guardApi(page);
      await use(guard);
      testInfo.annotations.push({ type: 'url', description: page.url() }); // for the Markdown results
      for (const [type, set] of [['api-not-faked', guard.unmocked], ['api-not-in-backend', guard.unknown]]) {
        for (const call of set) testInfo.annotations.push({ type, description: call });
      }
      if ((process.env.UI_API_GUARD || 'report') === 'strict' && testInfo.status === testInfo.expectedStatus) {
        base.expect([...guard.unknown], 'calls that do not exist in the backend').toEqual([]);
        base.expect([...guard.unmocked], 'calls the test did not fake').toEqual([]);
      }
    },
    { auto: true },
  ],
});

module.exports = { ...base, test, expect: base.expect };
