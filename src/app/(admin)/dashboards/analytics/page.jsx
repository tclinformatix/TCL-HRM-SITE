'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * The unified analytics workspace, at the route the employee dashboard used to
 * own. Taken over in place rather than given a new address, so the app's root
 * redirect, the sidebar entry, the `analytics` permission feature and everyone's
 * bookmarks keep working with no coordination.
 *
 * What used to be here -- 3,558 lines of inline `fetch`, inline Chart.js and
 * hand-rolled cards -- is now the My Workspace tab, built from the shared
 * component kit and the shared data hook. A copy of the old page is kept at
 * `src/legacy/employee-dashboard-page.jsx.bak` until Phase 12; it is outside
 * `src/app/`, so it is neither routed nor compiled.
 *
 * `analytics:view` is the entry ticket. Which tabs appear inside is the
 * manifest's decision, computed from the caller's whole permission set.
 */
const AnalyticsWorkspacePage = () => (
  <PageAccessGuard featureName="analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading workspace…" />}>
      <DashboardShell renderTab={renderTab} />
    </Suspense>
  </PageAccessGuard>
)

export default AnalyticsWorkspacePage
