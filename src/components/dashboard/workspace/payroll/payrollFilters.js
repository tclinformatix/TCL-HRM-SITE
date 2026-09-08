'use client'

/**
 * The filter controls on this page are the app's, not this folder's.
 *
 * Everywhere else in NEXORA a filter is a `UniversalSearchableDropdown` — searchable,
 * clearable, keyboard-navigable, portal-rendered so the menu is never clipped by the
 * card it sits in, and themed with the rest of the app. The dashboard's own `ScopeBar`
 * was converted to it for exactly that reason, and its reasoning applies here with more
 * force, not less:
 *
 *   * this deployment carries **twelve pay periods** in the selector and sixty-odd
 *     `CompanyDepartment` rows (one per location, so "Civil Engineering" appears fifteen
 *     times), and a native `<select>` over either is a scroll-and-squint exercise;
 *   * the period names are the one thing on this page a reader arrives knowing —
 *     "March" — so typing it is the fastest route to it and a native select cannot
 *     offer that;
 *   * the pay-period control sits inside a gradient `Card` in the header, which clips
 *     an in-flow menu at its edge. `renderInPortal` is what stops that.
 *
 * These settings are shared so the three controls on this page cannot drift from each
 * other or from `ScopeBar`, which is the whole point of having them in one place.
 */

/** The settings every filter on this page shares with `ScopeBar`'s. */
export const SHARED_DROPDOWN = {
  size: 'sm',
  searchable: true,
  renderInPortal: true,
  valueKey: 'id',
  labelKey: 'name',
  truncateLength: 26,
}

/**
 * Pay-period selectors.
 *
 * Longer truncation than the shared default because a period name carries its year
 * ("September 2026") and clipping it to "September 20…" removes the half that
 * distinguishes it from the same month a year earlier — which is precisely the mistake
 * a comparison page must not invite.
 */
export const PERIOD_DROPDOWN = {
  ...SHARED_DROPDOWN,
  truncateLength: 32,
}

/**
 * Pay periods as dropdown options, newest first.
 *
 * `payroll.periods` returns them oldest-first because a trend reads forwards; a
 * selector reads most-recent-first, and this is the single place that flip happens so
 * the header and the comparison band cannot disagree about the order.
 *
 * The ids are stringified because the URL and the component's `value` are strings while
 * the API sends integers, and a mismatched type silently shows the placeholder instead
 * of the selection.
 */
export const periodOptions = (periods = []) =>
  [...periods].reverse().map((row) => ({ id: String(row.id), name: row.name }))
