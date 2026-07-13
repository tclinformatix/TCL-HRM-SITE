/**
 * Turns the capable-vendors payload into `SearchableCheckboxList` items.
 *
 * The backend has already ranked the vendors (full coverage -> partial -> none),
 * so the order is preserved as-is. Each row gets:
 *   - a coverage badge  ("Covers 3/4" / "No match")
 *   - pills for the requested items that vendor can actually deliver
 *
 * A vendor may cover an item three ways; exact beats sub-category beats category,
 * and the pill colour reflects that so a precise match reads stronger than a
 * broad "they do this whole category" match.
 */

const MAX_PILLS = 4

const VIA_VARIANT = {
  ITEM: 'success',       // tagged this exact item
  SUBCATEGORY: 'info',   // tagged the item's sub-category
  CATEGORY: 'primary',   // tagged the item's category
}

const VIA_LABEL = {
  ITEM: 'exact item match',
  SUBCATEGORY: "matched via the item's sub-category",
  CATEGORY: "matched via the item's category",
}

const levelVariant = (level) =>
  level === 'full' ? 'success' : level === 'partial' ? 'warning' : 'muted'

/** @param {Array} suppliers - the `suppliers` array from getCapableVendors */
export const buildSupplierItems = (suppliers = []) =>
  suppliers.map((s) => {
    const matched = s.matched_items || []
    const shown = matched.slice(0, MAX_PILLS)

    const pills = shown.map((m) => ({
      text: m.label,
      variant: VIA_VARIANT[m.via] || 'primary',
      title: `${m.label}${m.sku ? ` (${m.sku})` : ''} — ${VIA_LABEL[m.via] || 'match'}`,
    }))

    // One muted overflow pill: remaining matches + the rest of their catalogue.
    const hiddenMatches = Math.max(matched.length - shown.length, 0)
    const overflow = hiddenMatches + (s.other_capability_count || 0)
    if (overflow > 0) {
      pills.push({
        text: `+${overflow} more`,
        variant: 'muted',
        title: hiddenMatches
          ? `${hiddenMatches} more matching item(s), plus ${s.other_capability_count} other capability tag(s)`
          : `${s.other_capability_count} other capability tag(s) not needed for this RFQ`,
      })
    }

    const hasItems = (s.total_items || 0) > 0

    return {
      id: String(s.id),
      name: s.vendor_name || s.supplier_name,
      // No subtitle: the old one was the literal word "Supplier" (supplier_code
      // is never sent), and the raw UUID badge is switched off by the caller.
      badgeText: hasItems
        ? (s.matched_count ? `Covers ${s.matched_count}/${s.total_items}` : 'No match')
        : undefined,
      badgeVariant: hasItems ? levelVariant(s.match_level) : undefined,
      badgeTitle: hasItems
        ? `Can deliver ${s.matched_count} of the ${s.total_items} item(s) in this RFQ`
        : undefined,
      pills,
      // kept for the caller's "only capable" filter + sorting
      matchLevel: s.match_level,
      matchedCount: s.matched_count || 0,
      isPreferred: !!s.is_preferred_any,
    }
  })

/** Plain rows for when no RFQ source is chosen yet (nothing to match against). */
export const buildPlainSupplierItems = (suppliers = []) =>
  suppliers.map((s) => ({
    id: String(s.id),
    name: s.supplier_name || s.vendor_name,
  }))
