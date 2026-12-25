'use client';

import React, { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Col, Form } from 'react-bootstrap';
import { CrudWorkspaceHub, UniversalDatePicker, useWorkspaceScope } from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import AgeingTab from '@/components/sales/receivables/AgeingTab';
import StatementTab from '@/components/sales/receivables/StatementTab';
import DunningTab from '@/components/sales/receivables/DunningTab';
import { isoToday, monthStart } from '@/components/sales/salesHelpers';
import { receivablesO2cApi } from '../_shared/salesO2cApi';
import { RECEIVABLES_CONFIG } from './config/module.config';

const RECEIVABLES_COMPANY_SCOPE = {
  utilsApi: () => receivablesO2cApi.getUtils({ static: 'true' }),
  urlKey: 'company',
  autoSelectFirst: true,
  syncUrl: true,
  clearParamsOnChange: ['customer', 'page', 'search'],
};

function AgeingWorkspaceTab() {
  const searchParams = useSearchParams();
  const { companyId, navigateTab } = useWorkspaceScope();
  const asOf = searchParams.get('as_of') || '';

  return (
    <AgeingTab
      company={companyId}
      asOf={asOf}
      onCustomer={(id) => navigateTab('statement', { params: { customer: id } })}
    />
  );
}

function StatementWorkspaceTab() {
  const searchParams = useSearchParams();
  const { can, patchScopeUrl } = useWorkspaceScope();
  const customer = searchParams.get('customer') || '';
  const dateTo = searchParams.get('date_to') || isoToday();
  const dateFrom = searchParams.get('date_from') || monthStart(dateTo);

  return (
    <StatementTab
      customer={customer}
      dateFrom={dateFrom}
      dateTo={dateTo}
      onDates={patchScopeUrl}
      canExport={can?.export}
    />
  );
}

function DunningWorkspaceTab() {
  const searchParams = useSearchParams();
  const { companyId, can } = useWorkspaceScope();
  const asOf = searchParams.get('as_of') || '';

  return (
    <DunningTab
      company={companyId}
      asOf={asOf}
      canLog={can?.create}
      canHistory={can?.auditView}
      canExport={can?.export}
      canModelHistory={can?.auditViewModel}
    />
  );
}

const RECEIVABLES_TABS = [
  {
    key: 'ageing',
    label: 'Ageing',
    icon: 'solar:hourglass-broken',
    guideAnchor: 'receivables.tab.ageing',
    component: AgeingWorkspaceTab,
  },
  {
    key: 'statement',
    label: 'Statement',
    icon: 'solar:document-text-broken',
    guideAnchor: 'receivables.tab.statement',
    component: StatementWorkspaceTab,
  },
  {
    key: 'dunning',
    label: 'Dunning',
    icon: 'solar:letter-broken',
    guideAnchor: 'receivables.tab.dunning',
    component: DunningWorkspaceTab,
  },
];

/** AR ageing, customer statements and payment reminders, read off the same open items as Collections. */
export default function ReceivablesPage() {
  const searchParams = useSearchParams();
  const customer = searchParams.get('customer') || '';
  const asOf = searchParams.get('as_of') || '';
  const maxDate = useMemo(() => isoToday(), []);

  return (
    <CrudWorkspaceHub
      config={RECEIVABLES_CONFIG}
      tabs={RECEIVABLES_TABS}
      tabKey="tab"
      defaultTab="ageing"
      preserveParams={['company']}
      companyScope={RECEIVABLES_COMPANY_SCOPE}
      scopeBarExtra={({ activeTab, companyId, patchScopeUrl }) =>
        activeTab === 'statement' ? (
          <Col xs={12} sm={6} md={5} lg={4}>
            {companyId && (
              <CustomerPicker
                companyId={companyId}
                value={customer}
                onChange={(value) => patchScopeUrl({ customer: value || '' })}
              />
            )}
          </Col>
        ) : (
          <Col xs={6} md={3} lg={2}>
            <Form.Label className="fs-12 mb-1">As of</Form.Label>
            <UniversalDatePicker
              size="sm"
              value={asOf}
              max={maxDate}
              onChange={(e) => patchScopeUrl({ as_of: e.target.value })}
            />
          </Col>
        )
      }
    />
  );
}
