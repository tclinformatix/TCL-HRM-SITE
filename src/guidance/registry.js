/**
 * Which pages have a guide, and how to load it.
 *
 * Each entry is a dynamic import, so webpack puts every guide in its own chunk
 * and a page downloads its guide only when the user asks for help (or when the
 * browser is idle after the help button has rendered -- see GuidanceContext).
 * This file is the only guidance code in a page's first-load JavaScript, so
 * keep it to one line per guide.
 *
 * Keys are MENU_ITEMS keys (src/assets/data/menu-items.js), which is what the
 * provider resolves from the URL. A sub-view that has no menu item of its own
 * -- a detail page, a wizard -- uses `<menuKey>/<view>` and passes it to
 * <PageTitle guideKey=… /> explicitly.
 *
 * Add a guide: create content/<module>/<key>.guide.js and add one line here.
 * The vitest suite (src/__tests__/guidance.test.js) checks both halves.
 */
export const GUIDE_LOADERS = {
  company: () => import('./content/business-company/company.guide.js'),
}

export const hasGuide = (key) => Boolean(key && Object.prototype.hasOwnProperty.call(GUIDE_LOADERS, key))

const cache = new Map()

/**
 * Loads a guide once; later calls share the same promise. A failed load is
 * evicted so the next click can retry (a chunk can fail on a flaky network).
 * @returns {Promise<import('./schema').Guide|null>}
 */
export const loadGuide = (key) => {
  if (!hasGuide(key)) return Promise.resolve(null)
  if (!cache.has(key)) {
    const promise = GUIDE_LOADERS[key]()
      .then((mod) => mod.default)
      .catch((err) => {
        cache.delete(key)
        throw err
      })
    cache.set(key, promise)
  }
  return cache.get(key)
}
