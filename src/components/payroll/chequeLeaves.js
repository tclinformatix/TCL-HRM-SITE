/**
 * Pure helpers for choosing cheque pages (leaves) in the Disburse window.
 *
 * A consolidated cheque is written on one page; a per-employee run needs one page per
 * cheque payee. Pages open on the book's next free ones — what ERP would have used anyway —
 * and the user may swap them.
 */

/** The first `count` free pages, as ids. */
export const defaultLeafIds = (leaves, count) =>
  (leaves || []).slice(0, Math.max(0, count || 0)).map((leaf) => String(leaf.id))

/**
 * `{ [employeeId]: leafId }` — pages handed out in batch order, so the first selected
 * page (by page number) goes to the first cheque payee.
 */
export const assignLeaves = (employees, leafIds, leaves = null) => {
  const ids = (leafIds || []).map(String)
  const order = leaves
    ? new Map(leaves.map((leaf, index) => [String(leaf.id), index]))
    : null
  const sorted = order
    ? [...ids].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
    : ids
  const result = {}
  ;(employees || []).forEach((employee, index) => {
    if (sorted[index]) result[String(employee.id)] = sorted[index]
  })
  return result
}

/** Why a per-employee page selection cannot be submitted, or null. */
export const leafSelectionError = (selectedIds, needed, available = null) => {
  if (!needed) return null
  if (available != null && available < needed) {
    return `This book has only ${available} free page(s) but ${needed} cheque(s) are needed.`
  }
  const count = (selectedIds || []).length
  if (count !== needed) {
    return `Select exactly ${needed} cheque page(s) — ${count} selected.`
  }
  return null
}

/** Toggle one page, never letting the selection grow past `max`. */
export const toggleLeaf = (selectedIds, leafId, max) => {
  const id = String(leafId)
  const current = (selectedIds || []).map(String)
  if (current.includes(id)) return current.filter((value) => value !== id)
  if (max != null && current.length >= max) return current
  return [...current, id]
}

/** Label of a page id, for the Review step. */
export const leafLabel = (leaves, leafId) =>
  (leaves || []).find((leaf) => String(leaf.id) === String(leafId))?.label || ''
