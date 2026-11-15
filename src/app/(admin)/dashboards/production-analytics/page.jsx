'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * Production Analytics — the plant area of the analytics workspace.
 *
 * Same two gates as Sales Analytics: `production-analytics` is the MENU feature
 * (sidebar entry + this URL), the manifest then offers the `production` tab only to
 * holders of the production-reports permission its widgets read.
 */
const ProductionAnalyticsPage = () => (
  <PageAccessGuard featureName="production-analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading production analytics…" />}>
      <DashboardShell renderTab={renderTab} lockedTab="production" title="Production Analytics" />
    </Suspense>
  </PageAccessGuard>
)

export default ProductionAnalyticsPage
