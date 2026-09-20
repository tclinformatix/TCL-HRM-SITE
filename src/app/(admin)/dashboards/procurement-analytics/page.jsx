'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * Procurement Analytics — one of the analytics areas that used to be a tab.
 *
 * Its own route so the sidebar can name it and highlight it: the menu resolves
 * the active item from the pathname alone, so eight entries sharing one path
 * with different `?tab=` values would all have matched the same page.
 *
 * Two gates, deliberately, and they are not redundant. `procurement-analytics` is the
 * MENU feature — it decides whether this entry is in your sidebar and whether
 * this URL opens at all. The manifest then decides whether the `procurement` tab is
 * offered, from the module permissions its widgets actually read. Holding the
 * first without the second gets an honest "not available to you" rather than a
 * blank frame, which is what `lockedTab` reports when the manifest omits it.
 */
const ProcurementAnalyticsPage = () => (
  <PageAccessGuard featureName="procurement-analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading purchase-to-pay analytics…" />}>
      {/* Approvals render inside the tab's action band, filtered to procurement
          documents, beside the work queue -- not as the shell's all-module panel. */}
      <DashboardShell renderTab={renderTab} lockedTab="procurement" title="Procurement Analytics"
                      approvalsPlacement="tab" />
    </Suspense>
  </PageAccessGuard>
)

export default ProcurementAnalyticsPage
