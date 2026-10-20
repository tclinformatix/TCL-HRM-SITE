/**
 * Drives the running app with Playwright and takes the manual's pictures.
 *
 * Read-only by contract: the only clicks it makes are the ones a guide marks
 * as safe -- `screens[].open` and flow steps with `next: 'click'` -- which
 * open modals and switch tabs. It never presses a save button. Typed example
 * values (`fill`) stay in the browser; the form is never submitted.
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from '@playwright/test'

const sel = (anchor) => `[data-guide="${anchor.replace(/["\\]/g, '\\$&')}"]`
// Some anchors exist twice (the Add Employee stepper has a mobile and a desktop copy): act on the visible one.
const visibleSel = (anchor) => `${sel(anchor)} >> visible=true`

// Dev-only chrome and moving parts that should not be in a manual.
const CLEAN_CSS = `
  nextjs-portal, #nprogress, .Toastify, [data-guide-ui], .guide-button, .guide-hint { display: none !important; }
  /* The app's boot splash is faded out by an animation, which is switched off below: left alone its logo shows through every transparent gap of the page. */
  #splash-screen { display: none !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
`

export async function openBrowser({ baseUrl, storageState, username, password, viewport, scale, skipSignIn = false }) {
  const browser = await chromium.launch()
  const hasState = storageState && fs.existsSync(storageState)
  const context = await browser.newContext({
    baseURL: baseUrl,
    viewport,
    deviceScaleFactor: scale,
    colorScheme: 'light',
    storageState: hasState ? storageState : undefined,
  })
  const page = await context.newPage()
  if (skipSignIn) return { browser, context, page } // rendering only, no app pages

  // The app redirects to /auth on the client after hydration, so the URL right
  // after goto() proves nothing: wait until either the app shell or the
  // sign-in page has actually rendered.
  const signedIn = async () => {
    await page.goto('/dashboards/analytics')
    await page
      .waitForFunction(() => location.pathname.startsWith('/auth/') || document.querySelector('.page-content .page-title-box'), null, { timeout: 30000 })
      .catch(() => {})
    return !page.url().includes('/auth/')
  }
  if (!(await signedIn())) {
    if (!username || !password) {
      await browser.close()
      throw new Error('Not signed in. Set E2E_USERNAME and E2E_PASSWORD (or provide a valid --state file).')
    }
    await page.goto('/auth/sign-in')
    await page.getByPlaceholder(/employee id|email/i).fill(username)
    await page.getByPlaceholder(/password/i).fill(password)
    await page.getByRole('button', { name: /sign in|log in/i }).click()
    await page.waitForURL((url) => !url.pathname.startsWith('/auth/'), { timeout: 30000 })
    if (!(await signedIn())) throw new Error('Sign-in did not stick (check the credentials).')
    if (storageState) {
      fs.mkdirSync(path.dirname(storageState), { recursive: true })
      await context.storageState({ path: storageState })
    }
  }
  return { browser, context, page }
}

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  // Skeletons and spinners mean data is still arriving.
  await page
    .waitForFunction(() => !document.querySelector('.placeholder-glow, .skeleton, .spinner-border'), null, { timeout: 15000 })
    .catch(() => {})
  await page.waitForTimeout(400)
}

/**
 * Opens the guide's page. A guide with `entry` lives on an `[id]` route: go to
 * the list, click its first row (navigation only, no side effect) and let the
 * app route there. The resolved URL is cached so later screens and flows skip
 * the list round-trip.
 */
const entryUrls = new Map()

async function freshPage(page, guide, company = null) {
  const entry = guide.entry
  if (entry && entryUrls.has(guide.key)) {
    await page.goto(entryUrls.get(guide.key))
  } else if (entry) {
    const listUrl = entry.route || guide.route
    await page.goto(listUrl)
    const row = page.locator(`${sel(entry.row)} tbody tr:first-child`).first()
    await row.waitFor({ state: 'visible', timeout: 20000 })
    const before = page.url()
    // The first cell, not the row's centre: the centre can land on a link or
    // button inside the row, which the table deliberately ignores.
    await row.locator('td').first().click()
    await page.waitForURL((u) => u.toString() !== before, { timeout: 20000 })
    entryUrls.set(guide.key, page.url())
  } else {
    // guide-capture=1 is read by pages that lock their own navigation (the Add Employee wizard).
    const query = company ? `guide-capture=1&company=${encodeURIComponent(company)}` : 'guide-capture=1'
    await page.goto(`${guide.route}${guide.route.includes('?') ? '&' : '?'}${query}`)
  }
  await page.evaluate(() => document.documentElement.setAttribute('data-bs-theme', 'light'))
  await page.addStyleTag({ content: CLEAN_CSS })
  await settle(page)
  // A manual should show the filters, not a collapsed "Filters" bar.
  // FilterContainer labels its toggle "Expand filters" on every Nexora page.
  for (const toggle of await page.locator('[aria-label="Expand filters"]').all()) {
    await toggle.click().catch(() => {})
  }
  await page.waitForTimeout(300)
}

async function clickAnchor(page, anchor) {
  const target = page.locator(visibleSel(anchor)).first()
  await target.waitFor({ state: 'visible', timeout: 15000 })
  await target.click()
  await settle(page)
}

/**
 * Steps a flow needs to reach its next picture but that are not a plain click on
 * the step's own element: pick a dropdown option, a date, a row, tick boxes.
 * Same rule as `next: 'click'`: only things that change what the page shows, never
 * anything that saves, deletes or sends.
 *
 *   click    click the anchor
 *   row      click the first body row of the table in the anchor (go to the next wizard step / detail page)
 *   item     click the first button, link or role=button inside the anchor (a catalogue card)
 *   choose   open the dropdown in the anchor and pick an option (`value` = its text, default the first)
 *   date     open the date picker in the anchor and pick the first selectable day
 *   tick     tick the first `value` (default 1) row checkboxes, or the first checkbox of a form block
 */
async function runActs(page, acts = [], log = console.log) {
  for (const act of acts) {
    try {
      const target = page.locator(visibleSel(act.anchor)).first()
      await target.waitFor({ state: 'visible', timeout: 15000 })
      if (act.do === 'click') {
        await target.click()
      } else if (act.do === 'row') {
        await target.locator('tbody tr').first().locator('td').first().click()
      } else if (act.do === 'item') {
        await target.locator('[role="button"], button, a[href]').first().click()
      } else if (act.do === 'choose') {
        await target.locator('.form-control, [role="combobox"], button').first().click()
        const menu = page.locator('[data-guide-popup="true"]').last()
        await menu.waitFor({ state: 'visible', timeout: 10000 })
        const options = menu.locator('button')
        await (act.value ? options.filter({ hasText: act.value }).first() : options.first()).click()
      } else if (act.do === 'date') {
        await target.locator('.form-control').first().click()
        const day = page.locator('.custom-calendar-popover button:not([disabled])').filter({ hasText: /^\d{1,2}$/ }).first()
        await day.waitFor({ state: 'visible', timeout: 10000 })
        await day.click()
      } else if (act.do === 'tick') {
        let boxes = target.locator('tbody input[type="checkbox"]:not(:disabled)')
        if (!(await boxes.count())) boxes = target.locator('input[type="checkbox"]:not(:disabled)')
        const n = Math.min(act.value || 1, await boxes.count())
        for (let i = 0; i < n; i++) await boxes.nth(i).check({ force: true })
      } else {
        throw new Error(`unknown act "${act.do}"`)
      }
      await settle(page)
    } catch (err) {
      log(`    act ${act.do} on ${act.anchor}: failed (${err.message.split('\n')[0]})`)
      return false
    }
  }
  return true
}

/** Numbered boxes over every visible anchor in `items`; returns the legend in reading order. */
async function drawCallouts(page, items, { single = false, skip = [] } = {}) {
  return page.evaluate(
    ({ items, single, skip }) => {
      // Same rule as hints mode: only what the reader can actually see, after
      // every overflow-clipping ancestor (collapsed sections, scrolled bodies).
      const visibleRect = (el) => {
        let { top, left, right, bottom } = el.getBoundingClientRect()
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const cs = getComputedStyle(p)
          if (cs.display === 'none' || cs.visibility === 'hidden') return null
          if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
            const c = p.getBoundingClientRect()
            top = Math.max(top, c.top); left = Math.max(left, c.left)
            right = Math.min(right, c.right); bottom = Math.min(bottom, c.bottom)
          }
        }
        return right - left >= 8 && bottom - top >= 8 ? { top, left, width: right - left, height: bottom - top, bottom } : null
      }
      document.getElementById('__guide_callouts')?.remove()
      const layer = document.createElement('div')
      layer.id = '__guide_callouts'
      layer.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none'
      // With a modal open, only what is inside it: the page behind is covered.
      const scope = [...document.querySelectorAll('.modal.show')].pop() || document
      const visible = []
      for (const item of items) {
        if (skip.includes(item.anchor)) continue
        const el = [...scope.querySelectorAll(`[data-guide="${item.anchor}"]`)].find((n) => n.getClientRects().length)
        const r = el && visibleRect(el)
        if (!r || r.bottom < 0 || r.top > innerHeight) continue
        visible.push({ item, r })
      }
      visible.sort((a, b) => Math.round(a.r.top / 12) - Math.round(b.r.top / 12) || a.r.left - b.r.left)
      visible.forEach(({ r }, i) => {
        const box = document.createElement('div')
        box.style.cssText = `position:fixed;top:${r.top - 3}px;left:${r.left - 3}px;width:${r.width + 6}px;height:${r.height + 6}px;border:2px solid #e8590c;border-radius:6px;background:rgba(232,89,12,.06)`
        layer.appendChild(box)
        if (!single) {
          const badge = document.createElement('div')
          badge.textContent = String(i + 1)
          badge.style.cssText = `position:fixed;top:${Math.max(2, r.top - 11)}px;left:${Math.max(2, r.left - 11)}px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#e8590c;color:#fff;font:700 12px/22px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff`
          layer.appendChild(badge)
        }
      })
      document.body.appendChild(layer)
      return visible.map(({ item }, i) => ({ n: i + 1, anchor: item.anchor }))
    },
    { items, single, skip }
  )
}

/** The picture frame: the open modal if there is one, else the page content area. */
async function frame(page) {
  return page.evaluate(() => {
    const modal = [...document.querySelectorAll('.modal.show .modal-content')].pop()
    // The page's own content, not .page-content: that one stretches to the
    // viewport and would add a band of empty space under short pages.
    const el = modal || document.querySelector('.page-content > .container-fluid') || document.querySelector('.page-content') || document.body
    const r = el.getBoundingClientRect()
    const pad = modal ? 0 : 8
    const x = Math.max(0, r.left - pad)
    const y = Math.max(0, r.top - pad)
    return {
      x,
      y,
      width: Math.min(innerWidth - x, r.width + 2 * pad),
      height: Math.min(innerHeight - y, r.height + 2 * pad),
    }
  })
}

/** Narrow a frame to a window around one element, so a step's picture shows the step. */
async function focusClip(page, clip, anchor) {
  const r = await page.locator(visibleSel(anchor)).first().boundingBox()
  if (!r) return clip
  // Full width (cutting a form mid-word reads as a broken screenshot); only
  // the height is narrowed to a band around the element.
  const height = Math.min(clip.height, 460)
  const y = Math.min(Math.max(clip.y, r.y + r.height / 2 - height / 2), clip.y + clip.height - height)
  return { x: clip.x, y, width: clip.width, height }
}

/**
 * Tags the masked elements that can actually be seen. A mask paints over its
 * element's box even when a modal sits on top of it, so the list behind an open
 * form would otherwise turn half the figure grey. An element counts as seen if
 * any sample point inside it is its own topmost element; a partly covered one is
 * still masked (better a grey patch than a leaked name).
 */
async function tagExposedMasks(page, selectors) {
  return page.evaluate((selectors) => {
    document.querySelectorAll('[data-guide-mask-exposed]').forEach((el) => el.removeAttribute('data-guide-mask-exposed'))
    let n = 0
    for (const selector of selectors) {
      for (const el of document.querySelectorAll(selector)) {
        const r = el.getBoundingClientRect()
        const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, innerWidth - 1)
        const y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, innerHeight - 1)
        if (x1 <= x0 || y1 <= y0) continue
        let exposed = false
        for (let i = 0; i < 5 && !exposed; i++) {
          for (let j = 0; j < 5 && !exposed; j++) {
            const top = document.elementFromPoint(x0 + ((x1 - x0) * (i + 0.5)) / 5, y0 + ((y1 - y0) * (j + 0.5)) / 5)
            exposed = !!top && (el === top || el.contains(top))
          }
        }
        if (exposed) {
          el.setAttribute('data-guide-mask-exposed', '')
          n++
        }
      }
    }
    return n
  }, selectors)
}

async function shoot(page, file, masks, focus = null) {
  let clip = await frame(page)
  if (focus) clip = await focusClip(page, clip, focus)
  await tagExposedMasks(page, masks.map(sel))
  await page.screenshot({
    path: file,
    clip,
    mask: [page.locator('[data-guide-mask-exposed]')],
    maskColor: '#adb5bd',
  })
  await page.evaluate(() => document.getElementById('__guide_callouts')?.remove())
}

/**
 * Captures one guide: each screen with numbered callouts, then each flow step
 * with its element highlighted. Returns paths (relative to outDir) and legends.
 */
export async function captureGuide(page, guide, outDir, log = console.log, { unconfiguredCompany = null } = {}) {
  fs.mkdirSync(outDir, { recursive: true })
  const items = [...(guide.actions || []), ...(guide.fields || [])]
  const masks = guide.mask || []
  const result = { screens: [], flows: {} }

  const screens = guide.screens?.length ? guide.screens : [{ id: 'page', title: guide.title }]
  // Each element is numbered once per chapter: later figures of the same modal
  // only call out what is new on them (the fields of that tab).
  const explained = []
  for (const screen of screens) {
    try {
      await freshPage(page, guide)
      for (const anchor of screen.open || []) await clickAnchor(page, anchor)
      // A tall modal scrolls inside itself: bring the part this figure is about into view.
      if (screen.scrollTo) {
        await page.locator(visibleSel(screen.scrollTo)).first().scrollIntoViewIfNeeded()
        await page.waitForTimeout(300)
      }
      const legend = await drawCallouts(page, items, { skip: explained })
      explained.push(...legend.map((l) => l.anchor))
      const file = `${guide.key.replace('/', '__')}-screen-${screen.id}.png`
      await shoot(page, path.join(outDir, file), masks)
      result.screens.push({ ...screen, image: file, legend })
      log(`  screen ${screen.id}: ${legend.length} callouts`)
    } catch (err) {
      log(`  screen ${screen.id}: skipped (${err.message.split('\n')[0]})`)
    }
  }

  for (const flow of guide.flows || []) {
    const company = flow.company === 'unconfigured' ? unconfiguredCompany : null
    if (flow.company === 'unconfigured' && !company) log(`  flow ${flow.id}: no --unconfigured-company, pictured on the default company`)
    await freshPage(page, guide, company)
    await runActs(page, flow.start, log)
    const shots = []
    for (const [i, step] of flow.steps.entries()) {
      let image = null
      if (step.anchor) {
        const target = page.locator(visibleSel(step.anchor)).first()
        // Pages that load their data after navigation need a moment before the anchor exists.
        await target.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
        const visible = await target.isVisible().catch(() => false)
        if (visible) {
          await target.scrollIntoViewIfNeeded().catch(() => {})
          if (step.fill) {
            const input = target.locator('input:not([type=hidden]):not([type=file]), textarea').first()
            if (await input.count()) await input.fill(step.fill).catch(() => {})
          }
          await drawCallouts(page, [{ anchor: step.anchor }], { single: true })
          image = `${guide.key.replace('/', '__')}-flow-${flow.id}-${i + 1}.png`
          await shoot(page, path.join(outDir, image), masks, step.anchor)
          if (step.next === 'click') await clickAnchor(page, step.anchor).catch(() => {})
        }
      }
      if (step.act) await runActs(page, step.act, log)
      shots.push(image)
    }
    result.flows[flow.id] = shots
    log(`  flow ${flow.id}: ${shots.filter(Boolean).length}/${shots.length} steps pictured`)
  }
  return result
}
