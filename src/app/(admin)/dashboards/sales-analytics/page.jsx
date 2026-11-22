'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * Sales Analytics — the order-to-cash area of the analytics workspace.
 *
 * Same two gates as Procurement Analytics: `sales-analytics` is the MENU feature
 * (sidebar entry + this URL), the manifest then offers the `sales` tab only to
 * holders of the sales-reports permission its widgets read.
 */
const SalesAnalyticsPage = () => (
  <PageAccessGuard featureName="sales-analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading order-to-cash analytics…" />}>
      {/* Approvals render in the tab, filtered to this module, not as chrome above it. */}
      <DashboardShell renderTab={renderTab} lockedTab="sales" title="Sales Analytics"
                      approvalsPlacement="tab" />
    </Suspense>
  </PageAccessGuard>
)

export default SalesAnalyticsPage
