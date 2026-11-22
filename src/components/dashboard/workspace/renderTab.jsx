'use client'

import FinanceTab from './tabs/FinanceTab'
import HRAnalyticsTab from './tabs/HRAnalyticsTab'
import InventoryTab from './tabs/InventoryTab'
import MyWorkspaceTab from './tabs/MyWorkspaceTab'
import PayrollTab from './tabs/PayrollTab'
import ProcurementTab from './tabs/ProcurementTab'
import SalesTab from './tabs/SalesTab'
import ProductionTab from './tabs/ProductionTab'
import RequisitionTab from './tabs/RequisitionTab'
import ProjectsTab from './tabs/ProjectsTab'
import WidgetBoundary from './WidgetBoundary'

/**
 * Tab key -> the component that renders it.
 *
 * A registry rather than a switch inside the shell, so the shell stays about
 * chrome and each tab arrives as one entry here. A tab the manifest offers but
 * this map has no entry for renders an honest "not built yet" instead of a
 * blank frame -- which is the state most of them are in until their phase lands.
 */
const TAB_COMPONENTS = {
  workspace: MyWorkspaceTab,
  hr: HRAnalyticsTab,
  payroll: PayrollTab,
  projects: ProjectsTab,
  finance: FinanceTab,
  procurement: ProcurementTab,
  sales: SalesTab,
  production: ProductionTab,
  inventory: InventoryTab,
  requisition: RequisitionTab,
}

const renderTab = ({ tab, filters, queryParams, tabs, scope, user, approvals }) => {
  const Component = TAB_COMPONENTS[tab.key]
  // `approvals` is null unless the page asked to place the panel itself, so a
  // tab that ignores the prop simply never renders it and the shell's copy at
  // the top stays the only one.
  //
  // `queryParams` and `tabs` are passed to every tab and read by the ones that
  // want them: `queryParams` carries the scope bar's period and department in
  // the vocabulary an endpoint takes, and `tabs` lets a tab notice that the
  // caller was ALSO granted another area — which is how the HR page decides
  // whether to show a payroll strip without making a second permission check
  // that could disagree with the manifest.
  if (Component) {
    return (
      <Component
        tab={tab}
        filters={filters}
        queryParams={queryParams}
        tabs={tabs}
        scope={scope}
        user={user}
        approvals={approvals}
      />
    )
  }

  return (
    <WidgetBoundary
      status="ready"
      isEmpty
      minHeight={220}
      emptyMessage={`${tab.label} is not built yet`}
      emptyHint="This area is defined and permission-gated; its widgets arrive in a later phase."
    />
  )
}

export default renderTab
