/**
 * Anchors: how a guide finds an element on the page.
 *
 * An anchor is a `data-guide` attribute. It is the only coupling between guide
 * content and markup, so it is deliberately boring: a string that survives
 * restyling, re-ordering and label changes, which CSS classes and visible text
 * do not.
 *
 *   <Col md={6} {...guideAnchor('company.field.name')}>…</Col>
 *
 * Put the anchor on the element a user would point at: the button itself, or
 * the column that holds a field's label and input.
 *
 * Shared components (FilterActionButtons, SmartTableSection, AppModal) take a
 * `guideId` prop and derive their own sub-anchors from it, so a list page gets
 * most of its anchors from one prop each -- see `subAnchor`.
 */

export const GUIDE_ATTR = 'data-guide'

/** Spread onto an element: `{...guideAnchor('company.create')}`. */
export const guideAnchor = (id) => (id ? { [GUIDE_ATTR]: id } : {})

/** `subAnchor('company.list', 'search')` → props for `company.list.search`; nothing when no guideId. */
export const subAnchor = (guideId, part) => (guideId ? { [GUIDE_ATTR]: `${guideId}.${part}` } : {})

/** CSS selector for an anchor. Quotes are escaped, so any anchor string is safe. */
export const anchorSelector = (id) => `[${GUIDE_ATTR}="${String(id).replace(/["\\]/g, '\\$&')}"]`

/** The first visible element for an anchor, or null. */
export const findAnchor = (id, root = typeof document !== 'undefined' ? document : null) => {
  if (!root || !id) return null
  const nodes = root.querySelectorAll(anchorSelector(id))
  for (const node of nodes) {
    // No client rects: display:none or a closed tab pane. Zero height: inside
    // a collapsed section, which is "on the page" but not visible.
    const r = node.getBoundingClientRect()
    if (node.getClientRects().length > 0 && r.width > 0 && r.height > 0) return node
  }
  return null
}
