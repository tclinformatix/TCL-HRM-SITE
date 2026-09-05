'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * The Employee Workspace.
 *
 * Keeps the `/dashboards/analytics` address and the `analytics` feature it has
 * always had. That is the app's root redirect target, the sidebar entry and
 * everyone's bookmark, and `analytics` is a public feature every employee
 * already holds — so renaming either would cost a migration and a re-grant for
 * no gain. What changed is what is on it.
 *
 * It used to be a tab strip over eight areas. Each of those now has its own
 * route and its own sidebar entry, so this page is locked to the one tab it is
 * named after and draws no strip: the sidebar is the navigation.
 *
 * `approvalsPlacement="tab"` hands the Approval Center to the tab rather than
 * rendering it as chrome above everything, because on this page the identity
 * card and the calendar have to stay above the fold. The tab puts it directly
 * under them — still the first thing after "who am I", and still above the
 * employee's own statistics.
 */
const EmployeeWorkspacePage = () => (
  <PageAccessGuard featureName="analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading your workspace…" />}>
      <DashboardShell
        renderTab={renderTab}
        lockedTab="workspace"
        approvalsPlacement="tab"
        title="Employee Workspace"
      />
    </Suspense>
  </PageAccessGuard>
)

export default EmployeeWorkspacePage
