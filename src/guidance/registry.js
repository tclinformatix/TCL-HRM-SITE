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
  industry: () => import('./content/business-company/industry.guide.js'),
  'company-group': () => import('./content/business-company/company-group.guide.js'),
  'company-group/detail': () => import('./content/business-company/company-group.detail.guide.js'),
  company: () => import('./content/business-company/company.guide.js'),
  'company-location': () => import('./content/business-company/company-location.guide.js'),
  'company-location/detail': () => import('./content/business-company/company-location.detail.guide.js'),
  'company-department-type': () => import('./content/business-company/company-department-type.guide.js'),
  'company-department': () => import('./content/business-company/company-department.guide.js'),
  'company-department/detail': () => import('./content/business-company/company-department.detail.guide.js'),
  designation: () => import('./content/business-company/designation.guide.js'),
  'designation/detail': () => import('./content/business-company/designation.detail.guide.js'),
  'employee-id-settings': () => import('./content/business-company/employee-id-settings.guide.js'),
  'employee-id-settings/detail': () => import('./content/business-company/employee-id-settings.detail.guide.js'),
  'company-relationship': () => import('./content/business-company/company-relationship.guide.js'),
  'company-relationship/detail': () => import('./content/business-company/company-relationship.detail.guide.js'),
  'company/detail': () => import('./content/business-company/company.detail.guide.js'),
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
