'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import CardTabs from '@/components/ui/CardTabs'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import BaselineTab from './BaselineTab'
import ChangeRequestsPanel from './ChangeRequestsPanel'
import { scopeApi } from '../../../utils/scopeApi'

const SUB_TABS = [
  { eventKey: 'baselines', label: 'Baselines', icon: 'solar:layers-broken' },
  { eventKey: 'crs', label: 'Change Requests', icon: 'solar:refresh-square-broken' },
]

export default function ScopeTab({ projectCode, companyId }) {
  const searchParams = useSearchParams()
  const defaultSubTab = searchParams.get('subTab') || 'baselines'
  const [activeTab, setActiveTab] = useState(defaultSubTab)
  const { loading: permissionsLoading, can } = useModulePermissions('project-scope')

  // Fetch all utility lookup mappings for scope sub-features
  const {
    initLoading: utilsLoading,
    deliverables = {},
    scope_items = {},
    scope_change_requests = {},
    scope_change_line_actions = {},
    scopeItemsList = [],
    baseline_status = {},
    change_request_status = {},
  } = useModuleUtils(
    scopeApi.getUtils,
    {
      deliverables: { default: {} },
      scope_items: { default: {} },
      scope_change_requests: { default: {} },
      scope_change_line_actions: { default: {} },
      scopeItemsList: { default: [], deps: [companyId], key: 'scope_items' },
      baseline_status: { default: {} },
      change_request_status: { default: {} },
    },
    { companyId }
  )

  const deliverableTypeOptions = useOpt(deliverables)
  const inclusionOptions = useOpt(scope_items)
  const changeTypeOptions = useOpt(scope_change_requests)
  const lineActionOptions = useOpt(scope_change_line_actions)
  const baselineStatusOptions = useOpt(baseline_status)
  const crStatusOptions = useOpt(change_request_status)

  if (permissionsLoading || utilsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Loading scope settings…
      </div>
    )
  }

  if (!can.view) {
    return <div className="p-4 text-center text-muted border rounded bg-light">Access Denied to Scope</div>
  }

  return (
    <>
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <div className="pt-3">
        {activeTab === 'baselines' ? (
          <BaselineTab
            projectCode={projectCode}
            companyId={companyId}
            deliverableTypeOptions={deliverableTypeOptions}
            inclusionOptions={inclusionOptions}
            statusOptions={baselineStatusOptions}
          />
        ) : (
          <ChangeRequestsPanel
            projectCode={projectCode}
            companyId={companyId}
            can={can}
            changeTypeOptions={changeTypeOptions}
            inclusionOptions={inclusionOptions}
            lineActionOptions={lineActionOptions}
            scopeItemsList={scopeItemsList}
            statusOptions={crStatusOptions}
          />
        )}
      </div>
    </>
  )
}
