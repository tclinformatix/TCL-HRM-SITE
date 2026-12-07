'use client';

import React, { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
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
import FilterContainer from '@/components/ui/FilterContainer';
import LoadingComponent from '@/components/ui/LoadingComponent';
import LedgerTab from '@/components/sales/revenue/LedgerTab';
import RunsTab from '@/components/sales/revenue/RunsTab';
import {
  DeliveredNotInvoicedTab,
  ProfitCentersTab,
  SchedulesTab,
} from '@/components/sales/revenue/RevenueReports';
import { isoToday, monthStart } from '@/components/sales/salesHelpers';
import { ERP_SALES_UTILS_URL, revenueO2cApi } from '../_shared/salesO2cApi';
import { REVENUE_CONFIG } from './config/module.config';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/** Revenue: the ledger of every revenue line, deferred schedules, month-end runs, accrual base, profit centers. */
export default function RevenuePage() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    REVENUE_CONFIG,
    REVENUE_CONFIG.listPermissions
  );

  const {
    companies,
    companyId: company,
    loading: initLoading,
  } = useCompanySolver({
    utilsApi: () => revenueO2cApi.getUtils({ static: 'true' }),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const { data: lookupRes } = useQuery({
    queryKey: ['revenue-lookups', company],
    enabled: Boolean(company),
    staleTime: 60_000,
    queryFn: () => revenueO2cApi.getLookups(company).catch(() => null),
  });

  const lookups = lookupRes?.data || {
    sources: [],
    deferred_ready: false,
    accrual_ready: false,
  };

  const get = (key, fallback = '') => searchParams.get(key) || fallback;
  const dateTo = get('date_to', isoToday());
  const filters = useMemo(
    () => ({
      date_from: get('date_from', monthStart(dateTo)),
      date_to: dateTo,
      group_by: get('group_by', 'source'),
      source: get('source'),
      include_unposted: get('include_unposted'),
    }),
    [searchParams, dateTo] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const tabs = useMemo(
    () => [
      {
        key: 'ledger',
        label: 'Revenue Ledger',
        icon: 'solar:chart-2-broken',
        guideAnchor: 'revenue.tab.ledger',
        component: () => (
          <LedgerTab
            company={company}
            filters={filters}
            sources={lookups.sources || []}
            onFilters={patchUrl}
          />
        ),
      },
      {
        key: 'schedules',
        label: 'Deferred Revenue',
        icon: 'solar:calendar-broken',
        guideAnchor: 'revenue.tab.schedules',
        component: () => <SchedulesTab company={company} />,
      },
      {
        key: 'runs',
        label: 'Month-end Runs',
        icon: 'solar:calendar-mark-broken',
        guideAnchor: 'revenue.tab.runs',
        component: () => (
          <RunsTab company={company} can={can} ready={lookups} />
        ),
      },
      {
        key: 'dni',
        label: 'Delivered, Not Invoiced',
        icon: 'solar:delivery-broken',
        guideAnchor: 'revenue.tab.dni',
        component: () => (
          <DeliveredNotInvoicedTab
            company={company}
            asOf={get('as_of')}
            onAsOf={(value) => patchUrl({ as_of: value })}
          />
        ),
      },
      {
        key: 'profit-centers',
        label: 'Profit Centers',
        icon: 'solar:pie-chart-2-broken',
        guideAnchor: 'revenue.tab.profit-centers',
        component: () => (
          <ProfitCentersTab
            company={company}
            dateFrom={filters.date_from}
            dateTo={filters.date_to}
            unposted={filters.include_unposted}
            onFilters={patchUrl}
          />
        ),
      },
    ],
    [company, filters, lookups, patchUrl, can] // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Sales Management"
        title="Revenue"
        message="Loading..."
      />
    );
  }

  return (
    <ModuleGuard config={REVENUE_CONFIG} can={can}>
      <PageTitle title="Revenue" subName="Sales Management" />
      <FilterContainer
        collapsible={false}
        defaultCollapsed={false}
        {...guideAnchor('revenue.filters')}
      >
        <Row className="g-2">
          <Col
            xs={12}
            sm={6}
            md={4}
            lg={3}
            className="d-flex"
            {...guideAnchor('revenue.filters.company')}
          >
            <GlobalDropdown
              dropdownKey="company"
              staticOptions={companies}
              value={company}
              isHrm={false}
              utilsUrl={ERP_SALES_UTILS_URL}
              onChange={(e) => patchUrl({ company: readVal(e) })}
            />
          </Col>
        </Row>
      </FilterContainer>
      <div className="mt-3" data-guide="revenue.tabs">
        <CrudTabs
          tabs={tabs}
          tabKey="tab"
          defaultTab="ledger"
          can={can}
          preserveParams={['company']}
        />
      </div>
    </ModuleGuard>
  );
}
