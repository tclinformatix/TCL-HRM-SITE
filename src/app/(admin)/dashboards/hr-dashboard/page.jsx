import { redirect } from 'next/navigation'

/**
 * `/dashboards/hr-dashboard` -> the HR Analytics tab of the analytics workspace.
 *
 * The 4,519-line page that lived here is gone; every panel it drew is a widget
 * on `?tab=hr`, built from providers that scope their own querysets. It is kept
 * as a route rather than deleted so bookmarks, the `hr-dashboard` permission
 * feature and any link already sent to somebody keep working.
 *
 * A server-side redirect, so there is no flash of an empty page and no client
 * bundle for a route whose only job is to forward. Nobody is locked out by it:
 * `analytics` is a public feature (see `publicFeatures.js`) that every
 * authenticated user reaches without a grant, and which HR Analytics tabs the
 * workspace then shows is still decided by `hr-dashboard:view`, exactly as this
 * route was.
 *
 * A copy of the old page is at `src/legacy/hr-dashboard-page.jsx.bak` --
 * outside `src/app/`, so it is neither routed nor compiled.
 */
const HRDashboardRedirect = () => {
  redirect('/dashboards/analytics?tab=hr')
}

export default HRDashboardRedirect
