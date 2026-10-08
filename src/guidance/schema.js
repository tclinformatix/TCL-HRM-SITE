/**
 * The shape of a page guide, and the checks that keep one honest.
 *
 * A guide is plain data. The same object drives three things -- the in-app
 * panel, the guided tour and the PDF user manual (scripts/guidance-manual) --
 * so it must not hold JSX or functions: the PDF builder reads it in Node.
 *
 * Anchors tie the words to the screen. An anchor is the value of a
 * `data-guide` attribute (see ./anchor.js) and always starts with the guide's
 * key, e.g. `company.create` on the company page, so two guides can never
 * point at each other's elements.
 *
 * Text fields accept `**bold**` for UI element names (rendered by GuideText);
 * nothing else is interpreted, so guide content can never inject markup.
 *
 * @typedef {Object} GuideSection
 * @property {string} title
 * @property {string} body
 *
 * @typedef {Object} GuideAction  A button or control and what it does.
 * @property {string} anchor
 * @property {string} label       - the text on the control, as the user sees it
 * @property {string} does        - what happens when it is used
 * @property {string} [permission] - the permission action that shows it, e.g. 'create'
 *
 * @typedef {Object} GuideField   An input and what it means.
 * @property {string} anchor
 * @property {string} label
 * @property {string} meaning     - what the value is, in business terms
 * @property {boolean} [required]
 * @property {string} [format]    - the shape of a valid value
 * @property {string} [example]
 * @property {string} [rules]     - validation or side effects worth knowing
 * @property {string} [group]     - tab or section the field lives in
 *
 * @typedef {Object} GuideStep
 * @property {string} title
 * @property {string} text
 * @property {string} [anchor]    - element to highlight; omit for a centred note
 * @property {string} [result]    - what the user should see afterwards
 * @property {'click'} [next]     - clicking the element moves to the next step.
 *   ONLY for clicks with no side effect (open a modal, switch a tab): the PDF
 *   builder performs them against a real server.
 * @property {string} [fill]      - example value the PDF builder types into the field
 * @property {GuideAct[]} [act]   - what the PDF builder does AFTER taking this step's picture to reach
 *   the next one (pick a dropdown option, a date, a table row; tick boxes). Not shown in the app.
 *
 * @typedef {Object} GuideAct     One builder action, same no-side-effect rule as `next: 'click'`.
 * @property {string} anchor
 * @property {'click'|'row'|'item'|'choose'|'date'|'tick'} do
 * @property {string|number} [value] - `choose`: option text (default the first); `tick`: how many (default 1)
 *
 * @typedef {Object} GuideFlow
 * @property {string} id
 * @property {string} title
 * @property {string} [summary]
 * @property {'unconfigured'} [company] - the PDF builder pictures this flow on a
 *   company with nothing set up yet (its --unconfigured-company), for first-time
 *   setup steps that only show on an empty page.
 * @property {GuideAct[]} [start] - builder actions run once after the page loads, before step 1
 *   (for pages whose later steps sit behind a wizard: pick the company, then the location)
 * @property {GuideStep[]} steps
 *
 * @typedef {Object} GuideScreen  A state of the page worth a picture in the manual.
 * @property {string} id
 * @property {string} title
 * @property {string} [caption]
 * @property {string[]} [open]    - anchors the PDF builder clicks, in order, to reach the
 *   state from a fresh page load (open a modal, switch a tab). Same rule as
 *   `next: 'click'`: never anything that saves, deletes or sends.
 * @property {string} [scrollTo]  - anchor scrolled into view after `open`, for a figure of the lower part of a tall modal
 *
 * @typedef {Object} GuideEntry   How the PDF builder reaches a page that has no URL of its own
 *   (an `[id]` detail page): open `route`, click the first row of the list table, wait for navigation.
 * @property {string} [route]     - list page URL; defaults to the guide's route (the menu item's url)
 * @property {string} row         - anchor of the list table (e.g. `company.list`); must share the menu key
 *
 * @typedef {Object} Guide
 * @property {string} key         - MENU_ITEMS key, or `<menuKey>/<view>` for sub-views
 * @property {number} version     - bump when the content changes meaningfully
 * @property {string} title
 * @property {string} module      - top-level menu label, used to group the manual
 * @property {string} [route]     - URL the PDF builder opens; defaults to the menu item's url
 * @property {GuideEntry} [entry] - for `<menuKey>/detail` guides: how to reach the page
 * @property {string} summary
 * @property {string} [audience]
 * @property {GuideSection[]} [sections]
 * @property {GuideAction[]} [actions]
 * @property {GuideField[]} [fields]
 * @property {GuideFlow[]} [flows]
 * @property {GuideScreen[]} [screens] - manual screenshots; defaults to the page as loaded
 * @property {{q: string, a: string}[]} [faqs]
 * @property {string[]} [related] - other guide keys
 * @property {string[]} [mask]    - anchors the PDF builder blacks out (personal or financial data)
 * @property {string} updated     - ISO date of the last content review
 */

export const GUIDE_KEY_PATTERN = /^[a-z0-9-]+(\/[a-z0-9-]+)?$/

const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0

/** Every anchor a guide declares on actions and fields. */
export const declaredAnchors = (guide) => [
  ...(guide.actions || []).map((a) => a.anchor),
  ...(guide.fields || []).map((f) => f.anchor),
]

/** Every anchor a guide refers to anywhere. */
export const referencedAnchors = (guide) => [
  ...declaredAnchors(guide),
  ...(guide.flows || []).flatMap((flow) => flow.steps.map((s) => s.anchor).filter(Boolean)),
  ...(guide.screens || []).flatMap((screen) => screen.open || []),
  ...(guide.mask || []),
]

/**
 * Problems with a guide, as readable strings. Empty means valid.
 * @param {Guide} guide
 * @returns {string[]}
 */
export function validateGuide(guide) {
  const errors = []
  if (!guide || typeof guide !== 'object') return ['guide is not an object']

  const { key } = guide
  if (!GUIDE_KEY_PATTERN.test(key || '')) errors.push(`key "${key}" must be kebab-case, optionally "<menuKey>/<view>"`)
  if (!Number.isInteger(guide.version) || guide.version < 1) errors.push('version must be a positive integer')
  for (const prop of ['title', 'module', 'summary', 'updated']) {
    if (!nonEmpty(guide[prop])) errors.push(`${prop} is required`)
  }

  const prefix = `${key}.`
  if (guide.entry !== undefined) {
    const { entry } = guide
    if (!entry || typeof entry !== 'object') errors.push('entry must be an object')
    else {
      if (!nonEmpty(entry.row)) errors.push('entry.row is required')
      else if (entry.row.split('.')[0] !== String(key).split('/')[0]) {
        errors.push(`entry.row "${entry.row}" must start with the menu key "${String(key).split('/')[0]}."`)
      }
      if (entry.route !== undefined && !nonEmpty(entry.route)) errors.push('entry.route must be a non-empty string')
    }
  }
  const seen = new Set()
  const checkAnchor = (anchor, where) => {
    if (!nonEmpty(anchor)) return errors.push(`${where}: anchor is required`)
    if (!anchor.startsWith(prefix)) errors.push(`${where}: anchor "${anchor}" must start with "${prefix}"`)
  }

  ;(guide.actions || []).forEach((a, i) => {
    checkAnchor(a.anchor, `actions[${i}]`)
    if (!nonEmpty(a.label) || !nonEmpty(a.does)) errors.push(`actions[${i}]: label and does are required`)
    if (seen.has(a.anchor)) errors.push(`actions[${i}]: duplicate anchor "${a.anchor}"`)
    seen.add(a.anchor)
  })
  ;(guide.fields || []).forEach((f, i) => {
    checkAnchor(f.anchor, `fields[${i}]`)
    if (!nonEmpty(f.label) || !nonEmpty(f.meaning)) errors.push(`fields[${i}]: label and meaning are required`)
    if (seen.has(f.anchor)) errors.push(`fields[${i}]: duplicate anchor "${f.anchor}"`)
    seen.add(f.anchor)
  })

  const ACT_KINDS = ['click', 'row', 'item', 'choose', 'date', 'tick']
  const checkActs = (acts, where) => {
    if (acts === undefined) return
    if (!Array.isArray(acts)) return errors.push(`${where}: must be a list`)
    acts.forEach((a, k) => {
      if (!seen.has(a?.anchor)) errors.push(`${where}[${k}]: anchor "${a?.anchor}" is not declared in actions or fields`)
      if (!ACT_KINDS.includes(a?.do)) errors.push(`${where}[${k}]: do must be one of ${ACT_KINDS.join(', ')}`)
    })
  }

  const flowIds = new Set()
  ;(guide.flows || []).forEach((flow, i) => {
    if (!nonEmpty(flow.id) || !nonEmpty(flow.title)) errors.push(`flows[${i}]: id and title are required`)
    if (flowIds.has(flow.id)) errors.push(`flows[${i}]: duplicate id "${flow.id}"`)
    flowIds.add(flow.id)
    if (!Array.isArray(flow.steps) || flow.steps.length === 0) errors.push(`flows[${i}]: needs at least one step`)
    if (flow.company !== undefined && flow.company !== 'unconfigured') errors.push(`flows[${i}]: company must be "unconfigured"`)
    checkActs(flow.start, `flows[${i}].start`)
    ;(flow.steps || []).forEach((s, j) => {
      checkActs(s.act, `flows[${i}].steps[${j}].act`)
      if (!nonEmpty(s.title) || !nonEmpty(s.text)) errors.push(`flows[${i}].steps[${j}]: title and text are required`)
      if (s.anchor && !seen.has(s.anchor)) {
        errors.push(`flows[${i}].steps[${j}]: anchor "${s.anchor}" is not declared in actions or fields`)
      }
      if (s.next && s.next !== 'click') errors.push(`flows[${i}].steps[${j}]: next must be "click"`)
      if (s.next && !s.anchor) errors.push(`flows[${i}].steps[${j}]: next needs an anchor to click`)
    })
  })

  const screenIds = new Set()
  ;(guide.screens || []).forEach((screen, i) => {
    if (!nonEmpty(screen.id) || !nonEmpty(screen.title)) errors.push(`screens[${i}]: id and title are required`)
    if (screenIds.has(screen.id)) errors.push(`screens[${i}]: duplicate id "${screen.id}"`)
    screenIds.add(screen.id)
    if (screen.scrollTo && !seen.has(screen.scrollTo)) errors.push(`screens[${i}].scrollTo: anchor "${screen.scrollTo}" is not declared in actions or fields`)
    ;(screen.open || []).forEach((anchor, j) => {
      if (!seen.has(anchor)) errors.push(`screens[${i}].open[${j}]: anchor "${anchor}" is not declared in actions or fields`)
    })
  })

  ;(guide.mask || []).forEach((anchor, i) => checkAnchor(anchor, `mask[${i}]`))
  ;(guide.faqs || []).forEach((f, i) => {
    if (!nonEmpty(f.q) || !nonEmpty(f.a)) errors.push(`faqs[${i}]: q and a are required`)
  })

  return errors
}

/**
 * Declares a guide. In development an invalid guide is reported in the console
 * (the vitest suite fails on it too); production pays nothing for the check.
 * @param {Guide} guide
 * @returns {Guide}
 */
export function defineGuide(guide) {
  if (process.env.NODE_ENV !== 'production') {
    const errors = validateGuide(guide)
    if (errors.length) console.warn(`[guidance] ${guide?.key}:\n  ${errors.join('\n  ')}`)
  }
  return guide
}
