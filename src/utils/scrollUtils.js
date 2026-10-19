/**
 * scrollTableToTop
 *
 * Reliably scrolls up to the top of the table section or page content across
 * all possible scroll containers (.page-content, window, html, body, and card).
 *
 * @param {HTMLElement|string|null} [target] - Specific element or CSS selector to scroll into view
 * @param {'smooth'|'auto'} [behavior='smooth'] - Scroll behavior
 */
export const scrollTableToTop = (target = null, behavior = 'smooth') => {
  if (typeof window === 'undefined') return

  requestAnimationFrame(() => {
    // 1. If a specific target element or selector is provided, try scrolling it into view
    let targetEl = null
    if (typeof target === 'string') {
      targetEl = document.querySelector(target)
    } else if (target && target.nodeType === Node.ELEMENT_NODE) {
      targetEl = target
    }

    if (!targetEl) {
      targetEl =
        document.querySelector('.smart-table-section-animate') ||
        document.querySelector('.table-book-container') ||
        document.querySelector('.table-responsive') ||
        document.querySelector('.card')
    }

    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
      targetEl.scrollIntoView({ behavior, block: 'start' })
    }

    // 2. Also ensure internal table scroll container resets to top
    const tableResp = targetEl?.querySelector?.('.table-responsive') || (targetEl?.classList?.contains('table-responsive') ? targetEl : document.querySelector('.table-responsive'))
    if (tableResp && tableResp.scrollTop > 0) {
      if (typeof tableResp.scrollTo === 'function') {
        tableResp.scrollTo({ top: 0, behavior })
      } else {
        tableResp.scrollTop = 0
      }
    }

    // 3. Ensure all possible outer scroll containers are reset to top
    try {
      window.scrollTo({ top: 0, left: 0, behavior })
    } catch {
      window.scrollTo(0, 0)
    }

    const pageContent = document.querySelector('.page-content')
    if (pageContent && pageContent.scrollTop > 0) {
      if (typeof pageContent.scrollTo === 'function') {
        pageContent.scrollTo({ top: 0, behavior })
      } else {
        pageContent.scrollTop = 0
      }
    }

    const wrapper = document.querySelector('.wrapper')
    if (wrapper && wrapper.scrollTop > 0) {
      if (typeof wrapper.scrollTo === 'function') {
        wrapper.scrollTo({ top: 0, behavior })
      } else {
        wrapper.scrollTop = 0
      }
    }

    if (document.documentElement && document.documentElement.scrollTop > 0) {
      document.documentElement.scrollTop = 0
    }
    if (document.body && document.body.scrollTop > 0) {
      document.body.scrollTop = 0
    }
  })
}

export default scrollTableToTop
