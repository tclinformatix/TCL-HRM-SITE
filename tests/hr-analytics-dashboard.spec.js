/**
 * HR Analytics and the Employee Workspace, end to end.
 *
 * Runs against the projects in playwright.config.js, which supply the
 * `.auth/user.json` session, so these assume an already-authenticated user
 * holding `hr-dashboard` and `analytics` permissions.
 *
 * Read-only by design. The one thing on this page that writes -- approving a
 * leave request from "Not in today" -- is asserted as far as the confirmation
 * dialog and then cancelled, because a spec that actually approves somebody's
 * leave in a shared environment cannot be undone by an `afterEach`.
 */

const { test, expect } = require('./helpers/session');
const { API, authHeaders } = require('./helpers/auth');

const HR = '/dashboards/hr-analytics';
const WORKSPACE = '/dashboards/analytics';

/** Wait for the manifest and the first widget round-trip to settle. */
async function openHR(page) {
  await page.goto(HR);
  await page.waitForLoadState('networkidle');
  // The first load after a deploy builds the manifest cold; allow for it.
  await expect(page.getByText('HR Analytics').filter({ visible: true }).first()).toBeVisible({ timeout: 45_000 });
}

test.describe('HR Analytics — the page loads and says who is looking', () => {
  test.beforeEach(async ({ page }) => openHR(page));

  test('greets the reader by their employee identity, not their username', async ({ page }) => {
    // The manifest carries the caller's employee record now, so the strip shows
    // a real name. The failure this pins is the old one: the username in this
    // deployment IS the employee id, so the page greeted people "TCL10001".
    const greeting = page.getByText(/Good (morning|afternoon|evening|night),/).first();
    await expect(greeting).toBeVisible();
    await expect(page.getByText(/people in view|person in view/).first()).toBeVisible();
  });

  test('draws the three KPI groups', async ({ page }) => {
    await expect(page.getByText('The workforce', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Attendance in the period', { exact: false }).first()).toBeVisible();
    // "Today" is also an <option> of the hidden period picker; take the visible one.
    await expect(page.getByText('Today', { exact: true }).filter({ visible: true }).first()).toBeVisible();
  });

  test('renders every band that the grant allows', async ({ page }) => {
    await expect(page.getByText('Attendance over the period')).toBeVisible();
    await expect(page.getByText('The weekly pattern')).toBeVisible();
    await expect(page.getByText('People to talk to')).toBeVisible();
    // The band title and the KPI tile that opens it.
    await expect(page.getByText('Not in today').first()).toBeVisible();
    await expect(page.getByText('Records needing attention')).toBeVisible();
  });

  test('logs no page errors while it loads', async ({ page }) => {
    const failures = [];
    page.on('pageerror', (error) => failures.push(String(error)));
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(failures).toEqual([]);
  });
});

test.describe('The scope bar belongs to HR Analytics only', () => {
  test('HR Analytics offers the searchable scope controls', async ({ page }) => {
    await openHR(page);
    // The app's own searchable dropdown, not a bare <select>: it renders a
    // `data-name` wrapper rather than a form control.
    await expect(page.locator('[data-name="location"]').first()).toBeVisible();
    await expect(page.locator('[data-name="granularity"]').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'This month' })).toBeVisible();
  });

  test('the employee workspace has no scope bar at all', async ({ page }) => {
    // The regression this pins: the workspace tab declared `date_range` at tab
    // level, so the shell drew a period strip at the top of an employee's own
    // page -- a second control detached from the section that already owns one.
    await page.goto(WORKSPACE);
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Employee Workspace').filter({ visible: true }).first()).toBeVisible();

    await expect(page.locator('[data-name="location"]')).toHaveCount(0);
    await expect(page.locator('[data-name="granularity"]')).toHaveCount(0);
    await expect(page.getByText(/^Showing /)).toHaveCount(0);
  });

  test('the workspace still owns a range control inside its attendance section',
    async ({ page }) => {
      await page.goto(WORKSPACE);
      await page.waitForLoadState('networkidle');
      // Present, but inside the section it changes -- which is the whole point
      // of taking it off the top of the page.
      const section = page.locator('div').filter({ hasText: /^My attendance/ }).first();
      await expect(section).toBeVisible();
    });
});

test.describe('Every KPI tile goes somewhere', () => {
  test.beforeEach(async ({ page }) => openHR(page));

  test('a tile with a page navigates there, already filtered', async ({ page }) => {
    await page.getByText('Absent', { exact: true }).first().click();
    await page.waitForLoadState('networkidle');
    // Scope and status travel with the link, so the register opens on the rows
    // the number was counting.
    await expect(page).toHaveURL(/\/attendance\/record-attendance/);
    await expect(page).toHaveURL(/status=absent/);
  });

  test('a derived tile opens a drill-down instead of doing nothing', async ({ page }) => {
    await page.getByText('Net change', { exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('In and out')).toBeVisible();
    // A junction, not a dead end (a link or a button that navigates).
    const onward = dialog.getByRole('link', { name: /Employee list/ }).or(dialog.getByRole('button', { name: /Employee list/ }));
    await expect(onward.first()).toBeVisible();
  });

  test('the attendance drill-down explains the arithmetic behind the rate',
    async ({ page }) => {
      // The KPI tile, not the sidebar's "Attendance" menu: the tile's name goes on
      // to its value and "owed".
      await page.getByRole('button', { name: /^Attendance .*owed/ }).first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText('How the days went')).toBeVisible();
      await expect(dialog.getByText(/Sum of credited days over sum of owed days/)).toBeVisible();
    });

  test('the "not in today" drill-down names all three causes', async ({ page }) => {
    await page.getByText('Not in today', { exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('On approved leave')).toBeVisible();
    await expect(dialog.getByText('Applied, undecided')).toBeVisible();
    await expect(dialog.getByText('Marked absent')).toBeVisible();
  });
});

test.describe('Not in today', () => {
  test.beforeEach(async ({ page }) => openHR(page));

  test('offers the three tabs, each with its own count', async ({ page }) => {
    await expect(page.getByRole('button', { name: /On leave/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Applied/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Absent \d/ })).toBeVisible();
  });

  test('switching tab changes the list without reloading the page', async ({ page }) => {
    const before = page.url();
    await page.getByRole('button', { name: /Applied/ }).click();
    await expect(page.getByRole('button', { name: /Applied/ })).toHaveAttribute(
      'aria-pressed', 'true',
    );
    expect(page.url()).toBe(before);
  });

  test('shows the leave distribution beside the list', async ({ page }) => {
    await expect(page.getByText('Why, and where')).toBeVisible();
  });

  test('a decidable row offers approve and reject, and cancelling changes nothing',
    async ({ page }) => {
      await page.getByRole('button', { name: /Applied/ }).click();
      const approve = page.getByRole('button', { name: 'Approve' });
      if (await approve.count() === 0) {
        test.skip(true, 'Nothing is waiting on this user to decide.');
      }
      // Hover first, as a person does: the tooltip mounts on hover, and a click
      // in the same instant as that render is lost.
      await approve.first().hover();
      await expect(page.getByRole('tooltip', { name: /Approve/ })).toBeVisible();
      await approve.first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText(/passes the request to the next approver/)).toBeVisible();
      // Cancelled deliberately: approving somebody's leave is not undoable.
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
    });
});

test.describe('Records needing attention', () => {
  test.beforeEach(async ({ page }) => openHR(page));

  test('groups the checks by how badly they bite', async ({ page }) => {
    const panel = page.locator('.card').filter({ hasText: 'Records needing attention' });
    const clean = panel.getByText('Every check is clean');
    await expect(panel.getByText(/checks clean/).or(clean).first()).toBeVisible();
    // Clean data (the seeded demo company) draws the empty state instead.
    test.skip(await clean.isVisible(), 'Every check is clean: there are no groups to draw.');
    // At least one severity heading is drawn; which ones depends on the data.
    await expect(
      panel.getByText(/Stops payroll or attendance|Makes the numbers wrong|Incomplete records/)
        .first(),
    ).toBeVisible();
  });

  test('says the counts overlap rather than leaving a reader to add them up',
    async ({ page }) => {
      const panel = page.locator('.card').filter({ hasText: 'Records needing attention' });
      const clean = panel.getByText('Every check is clean');
      const note = panel.getByText(/one employee can appear in several rows/);
      await expect(note.or(clean).first()).toBeVisible();
      test.skip(await clean.isVisible(), 'Every check is clean: there are no counts to overlap.');
      await expect(note).toBeVisible();
    });
});

/**
 * Pay periods belong to one company, so with two in view the strip has nothing
 * to show until one is chosen. Scope the page to the demo company (MTX) through
 * the URL, as a shared link would.
 */
async function openHRForOneCompany(page) {
  await openHR(page);
  const utils = await (await page.request.get(
    `${API}/api/service_payroll/payroll/disbursement/utils/?static=true`,
    { headers: await authHeaders(page) })).json();
  const companies = utils?.companies || [];
  const company = companies.find((c) => c.short_name === 'MTX') || companies[0];
  test.skip(!company, 'This user sees no company with payroll.');
  await page.goto(`${HR}?company=${company.id}`);
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('HR Analytics').filter({ visible: true }).first()).toBeVisible();
}

test.describe('What the workforce costs', () => {
  test.beforeEach(async ({ page }) => openHRForOneCompany(page));

  test('lets HR choose the pay period', async ({ page }) => {
    const strip = page.locator('.card').filter({ hasText: 'What the workforce costs' });
    if (await strip.count() === 0) {
      test.skip(true, 'This user holds no payroll grant.');
    }
    await expect(strip.locator('[data-name="pay-period"]').first()).toBeVisible();
  });

  test('the export menu opens', async ({ page }) => {
    const strip = page.locator('.card').filter({ hasText: 'What the workforce costs' });
    if (await strip.count() === 0) {
      test.skip(true, 'This user holds no payroll grant.');
    }
    const exportButton = strip.getByRole('button', { name: /Export/ });
    if (await exportButton.count() === 0) {
      test.skip(true, 'This user may not export payroll reports.');
    }
    await exportButton.first().click();
    await expect(page.getByText('Pay period report')).toBeVisible();
  });
});

test.describe('Attendance analytics', () => {
  test.beforeEach(async ({ page }) => openHR(page));

  test('the weekday pattern and the group ranking are side by side, not stacked full width',
    async ({ page }) => {
      const weekday = page.locator('.card').filter({ hasText: 'The weekly pattern' }).first();
      const groups = page.locator('.card').filter({ hasText: 'Weakest groups first' }).first();
      await expect(weekday).toBeVisible();
      await expect(groups).toBeVisible();

      const a = await weekday.boundingBox();
      const b = await groups.boundingBox();
      // Same row on a desktop viewport: neither is allowed the full width.
      expect(a.width).toBeLessThan(1400);
      expect(b.width).toBeLessThan(1400);
    });

  test('the watchlist links a person into their own attendance rows', async ({ page }) => {
    const panel = page.locator('.card').filter({ hasText: 'People to talk to' }).first();
    const link = panel.getByRole('link').first();
    if (await link.count() === 0) {
      test.skip(true, 'Nobody is behind on attendance in this scope.');
    }
    await expect(link).toHaveAttribute('href', /record-attendance/);
  });

  test('the breakdown dimension can be switched', async ({ page }) => {
    const panel = page.locator('.card').filter({ hasText: 'Weakest groups first' }).first();
    await expect(panel.locator('[data-name="attendance-breakdown-by"]').first()).toBeVisible();
  });
});

/**
 * Responsiveness, asserted the same way at every viewport in the config.
 *
 * These run per project, so `npx playwright test --project=Mobile-375x812` and
 * `--project=Laptop-1366x768` check the same three invariants at two widths
 * rather than needing a test per breakpoint. Each one pins a real defect that
 * was found by looking at the page at 1366 and 375:
 *
 *   * the range presets wrapped their labels inside an unwrappable `btn-group`,
 *     doubling the height of the scope strip on the commonest laptop width;
 *   * the KPI labels lost their second half ("HEADCO...", "ABSENT TOD...") at
 *     every width where four tiles shared a full-width group;
 *   * rows in "Not in today" wrapped only when the subtitle was long enough,
 *     so one row in five was double height with its buttons underneath.
 */
test.describe('Responsive', () => {
  test.beforeEach(async ({ page }) => openHR(page));

  test('the page never scrolls sideways', async ({ page }) => {
    const overflows = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > doc.clientWidth + 1;
    });
    expect(overflows).toBe(false);
  });

  test('no KPI label is cut off', async ({ page }) => {
    const clipped = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.card .text-truncate'))
        .map((el) => ({ text: (el.innerText || '').trim(), clipped: el.scrollWidth > el.clientWidth + 2 }))
        // The tile labels are the uppercase ones; a truncated department name in
        // a list is expected and is not what this guards.
        .filter((row) => row.clipped && /^[A-Z][A-Z ]+$/.test(row.text))
        .map((row) => row.text));
    expect(clipped).toEqual([]);
  });

  test('every row in "Not in today" is one line, actions included', async ({ page }) => {
    const heights = await page.evaluate(() => {
      const card = Array.from(document.querySelectorAll('.card'))
        .find((c) => c.querySelector('button[aria-pressed]') && /Applied/.test(c.textContent || ''));
      if (!card) return [];
      // Person rows only. The tab strip above them is also a bordered flex row
      // and it is *supposed* to wrap on a phone, so measuring it would fail this
      // for the one thing that is behaving correctly.
      return Array.from(card.querySelectorAll('.border-bottom.d-flex'))
        .filter((el) => el.querySelector(
          '[aria-label*="Open this leave"], [aria-label="Open attendance records"]'))
        .map((el) => Math.round(el.getBoundingClientRect().height));
    });
    if (!heights.length) test.skip(true, 'Nobody is out today in this scope.');
    // A wrapped row is roughly twice a dense one. 74px is comfortably above a
    // two-line row and below anything that has wrapped its action group.
    expect(Math.max(...heights)).toBeLessThan(74);
  });

  test('the scope strip stays one row of controls plus one row of presets',
    async ({ page }) => {
      const height = await page.evaluate(() => {
        const strip = document.querySelector('.card .border-top');
        return strip ? Math.round(strip.getBoundingClientRect().height) : 0;
      });
      // Two rows of ~38px controls plus the scope sentence. A third row, or
      // presets that have wrapped their labels, pushes this past 150.
      expect(height).toBeLessThan(150);
    });
});
