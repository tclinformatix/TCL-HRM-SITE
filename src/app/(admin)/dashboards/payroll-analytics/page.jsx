'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * Payroll Analytics — one of the analytics areas that used to be a tab.
 *
 * Its own route so the sidebar can name it and highlight it: the menu resolves
 * the active item from the pathname alone, so eight entries sharing one path
 * with different `?tab=` values would all have matched the same page.
 *
 * Two gates, deliberately, and they are not redundant. `payroll-analytics` is the
 * MENU feature — it decides whether this entry is in your sidebar and whether
 * this URL opens at all. The manifest then decides whether the `payroll` tab is
 * offered, from the module permissions its widgets actually read. Holding the
 * first without the second gets an honest "not available to you" rather than a
 * blank frame, which is what `lockedTab` reports when the manifest omits it.
 *
 * `approvalsPlacement="tab"` hands the Approval Center to the tab instead of
 * rendering it as chrome above everything, for the same reason the HR page does
 * it: floating above the scope bar it was the one panel on the page that did not
 * answer to the filters directly under it, and here it belongs beside the runs it
 * is about — the payroll approvals waiting on you and the run they would release
 * read as one band, not as two screens apart.
 */
const PayrollAnalyticsPage = () => (
  <PageAccessGuard featureName="payroll-analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading payroll runs and periods analytics…" />}>
      <DashboardShell
        renderTab={renderTab}
        lockedTab="payroll"
        approvalsPlacement="tab"
        title="Payroll Analytics"
      />
    </Suspense>
  </PageAccessGuard>
)

export default PayrollAnalyticsPage
