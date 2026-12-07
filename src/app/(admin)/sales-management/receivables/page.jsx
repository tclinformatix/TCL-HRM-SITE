'use client';

import React, { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudTabs,
  GlobalDropdown,
  ModuleGuard,
  PageTitle,
  guideAnchor,
  useCompanySolver,
  useFeaturePermissions,
  useUrlFilter,
} from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import FilterContainer from '@/components/ui/FilterContainer';
import LoadingComponent from '@/components/ui/LoadingComponent';
import AgeingTab from '@/components/sales/receivables/AgeingTab';
import StatementTab from '@/components/sales/receivables/StatementTab';
import DunningTab from '@/components/sales/receivables/DunningTab';
import { isoToday, monthStart } from '@/components/sales/salesHelpers';
import {
  ERP_SALES_UTILS_URL,
  receivablesO2cApi,
} from '../_shared/salesO2cApi';
import { RECEIVABLES_CONFIG } from './config/module.config';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/** AR ageing, customer statements and payment reminders, read off the same open items as Collections. */
export default function ReceivablesPage() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    RECEIVABLES_CONFIG,
    RECEIVABLES_CONFIG.listPermissions
  );

  const {
    companies,
    companyId: company,
    loading: initLoading,
  } = useCompanySolver({
    utilsApi: () => receivablesO2cApi.getUtils({ static: 'true' }),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const tab = searchParams.get('tab') || 'ageing';
  const customer = searchParams.get('customer') || '';
  const asOf = searchParams.get('as_of') || '';
  const dateTo = searchParams.get('date_to') || isoToday();
  const dateFrom = searchParams.get('date_from') || monthStart(dateTo);

  const tabs = useMemo(
    () => [
      {
        key: 'ageing',
        label: 'Ageing',
        icon: 'solar:hourglass-broken',
        guideAnchor: 'receivables.tab.ageing',
        component: () => (
          <AgeingTab
            company={company}
            asOf={asOf}
            onCustomer={(id) => patchUrl({ tab: 'statement', customer: id })}
          />
        ),
      },
      {
        key: 'statement',
        label: 'Statement',
        icon: 'solar:document-text-broken',
        guideAnchor: 'receivables.tab.statement',
        component: () => (
          <StatementTab
            customer={customer}
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDates={patchUrl}
            canExport={can?.export}
          />
        ),
      },
      {
        key: 'dunning',
        label: 'Dunning',
        icon: 'solar:letter-broken',
        guideAnchor: 'receivables.tab.dunning',
        component: () => (
          <DunningTab
            company={company}
            asOf={asOf}
            canLog={can?.create}
            canHistory={can?.auditView}
            canExport={can?.export}
            canModelHistory={can?.auditViewModel}
          />
        ),
      },
    ],
    [company, asOf, customer, dateFrom, dateTo, patchUrl, can]
  );

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Sales Management"
        title="Receivables"
        message="Loading..."
      />
    );
  }

  return (
    <ModuleGuard config={RECEIVABLES_CONFIG} can={can}>
      <PageTitle title="Receivables" subName="Sales Management" />
      <FilterContainer
        collapsible={false}
        defaultCollapsed={false}
        {...guideAnchor('receivables.filters')}
      >
        <Row className="g-2 align-items-end">
          <Col
            xs={12}
            sm={6}
            md={4}
            lg={3}
            className="d-flex"
            {...guideAnchor('receivables.filters.company')}
          >
            <GlobalDropdown
              dropdownKey="company"
              staticOptions={companies}
              value={company}
              isHrm={false}
              utilsUrl={ERP_SALES_UTILS_URL}
              onChange={(e) =>
                patchUrl({ company: readVal(e), customer: '' })
              }
            />
          </Col>
          {tab === 'statement' ? (
            <Col xs={12} sm={6} md={5} lg={4}>
              {company && (
                <CustomerPicker
                  companyId={company}
                  value={customer}
                  onChange={(value) => patchUrl({ customer: value || '' })}
                />
              )}
            </Col>
          ) : (
            <Col xs={6} md={3} lg={2}>
              <Form.Label className="fs-12 mb-1">As of</Form.Label>
              <Form.Control
                size="sm"
                type="date"
                value={asOf}
                max={isoToday()}
                onChange={(e) => patchUrl({ as_of: e.target.value })}
              />
            </Col>
          )}
        </Row>
      </FilterContainer>
      <div className="mt-3" data-guide="receivables.tabs">
        <CrudTabs
          tabs={tabs}
          tabKey="tab"
          defaultTab="ageing"
          can={can}
          preserveParams={['company']}
        />
      </div>
    </ModuleGuard>
  );
}
