'use client'

import { Suspense } from 'react'
import DashboardShell from '@/components/dashboard/workspace/DashboardShell'
import renderTab from '@/components/dashboard/workspace/renderTab'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'

/**
 * Finance & Accounting — one of the analytics areas that used to be a tab.
 *
 * Its own route so the sidebar can name it and highlight it: the menu resolves
 * the active item from the pathname alone, so eight entries sharing one path
 * with different `?tab=` values would all have matched the same page.
 *
 * Two gates, deliberately, and they are not redundant. `finance-analytics` is the
 * MENU feature — it decides whether this entry is in your sidebar and whether
 * this URL opens at all. The manifest then decides whether the `finance` tab is
 * offered, from the module permissions its widgets actually read. Holding the
 * first without the second gets an honest "not available to you" rather than a
 * blank frame, which is what `lockedTab` reports when the manifest omits it.
 *
 * ## Why `approvalsPlacement="tab"`
 *
 * The default is `"top"`, which renders the cross-service Approval Center as
 * page chrome above everything else. On this page that was 286 items — mostly
 * requisitions, leave requests and BOQ budget versions — sitting above the
 * ledger. None of it is accounting work, and a finance reader scrolling past
 * nine months of leave requests to reach the balance sheet is the opposite of
 * what this page is for.
 *
 * `"tab"` hands the same payload to the tab instead of drawing it, which is
 * what the HR and Payroll pages already do. The Finance tab will render the
 * accounting slice of it — vouchers, payments and receipts awaiting a decision
 * — in its own action band; the requisition and leave queues stay where they
 * belong, on the workspace and HR pages that own them.
 */
const FinanceAnalyticsPage = () => (
  <PageAccessGuard featureName="finance-analytics" requiredAction="view">
    {/* `useSearchParams` needs a Suspense boundary to stay statically routable. */}
    <Suspense fallback={<LoadingComponent message="Loading the ledger analytics…" />}>
      <DashboardShell
        renderTab={renderTab}
        lockedTab="finance"
        title="Finance & Accounting"
        approvalsPlacement="tab"
      />
    </Suspense>
  </PageAccessGuard>
)

export default FinanceAnalyticsPage
