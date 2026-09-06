'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * HR Analytics — one of the analytics areas that used to be a tab.
 *
 * Its own route so the sidebar can name it and highlight it: the menu resolves
 * the active item from the pathname alone, so eight entries sharing one path
 * with different `?tab=` values would all have matched the same page.
 *
 * Two gates, deliberately, and they are not redundant. `hr-analytics` is the
 * MENU feature — it decides whether this entry is in your sidebar and whether
 * this URL opens at all. The manifest then decides whether the `hr` tab is
 * offered, from the module permissions its widgets actually read. Holding the
 * first without the second gets an honest "not available to you" rather than a
 * blank frame, which is what `lockedTab` reports when the manifest omits it.
 *
 * `approvalsPlacement="tab"` hands the Approval Center to the tab instead of
 * rendering it as chrome above everything. On this page it belongs inside the
 * layout, beside the queues it relates to and below the findings that explain
 * why they matter — floating above the scope bar it was the one panel on the
 * page that did not answer to the filters directly under it.
 */
const HRAnalyticsPage = () => (
  <PageAccessGuard featureName="hr-analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading the workforce analytics…" />}>
      <DashboardShell
        renderTab={renderTab}
        lockedTab="hr"
        approvalsPlacement="tab"
        title="HR Analytics"
      />
    </Suspense>
  </PageAccessGuard>
)

export default HRAnalyticsPage
