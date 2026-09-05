'use client'

import FinanceTab from './tabs/FinanceTab'
import HRAnalyticsTab from './tabs/HRAnalyticsTab'
import InventoryTab from './tabs/InventoryTab'
import MyWorkspaceTab from './tabs/MyWorkspaceTab'
import PayrollTab from './tabs/PayrollTab'
import ProcurementTab from './tabs/ProcurementTab'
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
  inventory: InventoryTab,
  requisition: RequisitionTab,
}

const renderTab = ({ tab, filters, scope, approvals }) => {
  const Component = TAB_COMPONENTS[tab.key]
  // `approvals` is null unless the page asked to place the panel itself, so a
  // tab that ignores the prop simply never renders it and the shell's copy at
  // the top stays the only one.
  if (Component) {
    return <Component tab={tab} filters={filters} scope={scope} approvals={approvals} />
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
