'use client';

import { CardTabs, useWorkspaceScope } from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import useWorkspaceSubTab from '../../_shared/useWorkspaceSubTab';
import BaselineTab from './components/BaselineTab';
import ChangeRequestsPanel from './components/ChangeRequestsPanel';
import { scopeApi } from './utils/scopeApi';

const SUB_TABS = [
  { eventKey: 'baselines', label: 'Baselines', icon: 'solar:layers-broken' },
  { eventKey: 'crs', label: 'Change Requests', icon: 'solar:refresh-square-broken' },
];

const SUB_TABS_KEYS = SUB_TABS.map((t) => t.eventKey);

export default function ScopeTab({ projectCode: propProjectCode }) {
  const { projectCode: scopeProjectCode, can } = useWorkspaceScope();
  const projectCode = propProjectCode || scopeProjectCode;
  const [validTab, setActiveTab] = useWorkspaceSubTab(SUB_TABS_KEYS, 'baselines');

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
      deliverables: { default: {}, deps: [projectCode] },
      scope_items: { default: {}, deps: [projectCode] },
      scope_change_requests: { default: {}, deps: [projectCode] },
      scope_change_line_actions: { default: {}, deps: [projectCode] },
      scopeItemsList: { default: [], key: 'scope_items', deps: [projectCode] },
      baseline_status: { default: {}, deps: [projectCode] },
      change_request_status: { default: {}, deps: [projectCode] },
    },
    { skipMount: true }
  );

  const deliverableTypeOptions = useOpt(deliverables);
  const inclusionOptions = useOpt(scope_items);
  const changeTypeOptions = useOpt(scope_change_requests);
  const lineActionOptions = useOpt(scope_change_line_actions);
  const baselineStatusOptions = useOpt(baseline_status);
  const crStatusOptions = useOpt(change_request_status);

  if (utilsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Loading scope settings…
      </div>
    );
  }

  return (
    <>
      <CardTabs tabs={SUB_TABS} activeKey={validTab} onSelect={setActiveTab} />
      <div className="pt-3">
        {validTab === 'baselines' ? (
          <BaselineTab
            projectCode={projectCode}
            deliverableTypeOptions={deliverableTypeOptions}
            inclusionOptions={inclusionOptions}
            statusOptions={baselineStatusOptions}
          />
        ) : (
          <ChangeRequestsPanel
            projectCode={projectCode}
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
  );
}
