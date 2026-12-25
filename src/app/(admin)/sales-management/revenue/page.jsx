'use client';

import React, { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CrudWorkspaceHub, useWorkspaceScope } from '@/core';
import LedgerTab from '@/components/sales/revenue/LedgerTab';
import RunsTab from '@/components/sales/revenue/RunsTab';
import {
  DeliveredNotInvoicedTab,
  ProfitCentersTab,
  SchedulesTab,
} from '@/components/sales/revenue/RevenueReports';
import { isoToday, monthStart } from '@/components/sales/salesHelpers';
import { revenueO2cApi } from '../_shared/salesO2cApi';
import { REVENUE_CONFIG } from './config/module.config';

const DEFAULT_LOOKUPS = {
  sources: [],
  deferred_ready: false,
  accrual_ready: false,
};

const REVENUE_COMPANY_SCOPE = {
  utilsApi: () => revenueO2cApi.getUtils({ static: 'true' }),
  urlKey: 'company',
  autoSelectFirst: true,
  syncUrl: true,
};

function useRevenueLookups(companyId) {
  const { data: lookupRes } = useQuery({
    queryKey: ['revenue-lookups', companyId],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: () => revenueO2cApi.getLookups(companyId).catch(() => null),
  });
  return lookupRes?.data || DEFAULT_LOOKUPS;
}

function LedgerWorkspaceTab() {
  const searchParams = useSearchParams();
  const { companyId, patchScopeUrl } = useWorkspaceScope();
  const lookups = useRevenueLookups(companyId);

  const dateTo = searchParams.get('date_to') || isoToday();
  const dateFrom = searchParams.get('date_from') || monthStart(dateTo);
  const groupBy = searchParams.get('group_by') || 'source';
  const source = searchParams.get('source') || '';
  const includeUnposted = searchParams.get('include_unposted') || '';

  const filters = useMemo(
    () => ({
      date_from: dateFrom,
      date_to: dateTo,
      group_by: groupBy,
      source,
      include_unposted: includeUnposted,
    }),
    [dateFrom, dateTo, groupBy, source, includeUnposted]
  );

  return (
    <LedgerTab
      company={companyId}
      filters={filters}
      sources={lookups.sources || []}
      onFilters={patchScopeUrl}
    />
  );
}

function SchedulesWorkspaceTab() {
  const { companyId } = useWorkspaceScope();
  return <SchedulesTab company={companyId} />;
}

function RunsWorkspaceTab() {
  const { companyId, can } = useWorkspaceScope();
  const lookups = useRevenueLookups(companyId);
  return <RunsTab company={companyId} can={can} ready={lookups} />;
}

function DniWorkspaceTab() {
  const searchParams = useSearchParams();
  const { companyId, patchScopeUrl } = useWorkspaceScope();
  const asOf = searchParams.get('as_of') || '';

  return (
    <DeliveredNotInvoicedTab
      company={companyId}
      asOf={asOf}
      onAsOf={(value) => patchScopeUrl({ as_of: value })}
    />
  );
}

function ProfitCentersWorkspaceTab() {
  const searchParams = useSearchParams();
  const { companyId, patchScopeUrl } = useWorkspaceScope();
  const dateTo = searchParams.get('date_to') || isoToday();
  const dateFrom = searchParams.get('date_from') || monthStart(dateTo);
  const unposted = searchParams.get('include_unposted') || '';

  return (
    <ProfitCentersTab
      company={companyId}
      dateFrom={dateFrom}
      dateTo={dateTo}
      unposted={unposted}
      onFilters={patchScopeUrl}
    />
  );
}

const REVENUE_TABS = [
  {
    key: 'ledger',
    label: 'Revenue Ledger',
    icon: 'solar:chart-2-broken',
    guideAnchor: 'revenue.tab.ledger',
    component: LedgerWorkspaceTab,
  },
  {
    key: 'schedules',
    label: 'Deferred Revenue',
    icon: 'solar:calendar-broken',
    guideAnchor: 'revenue.tab.schedules',
    component: SchedulesWorkspaceTab,
  },
  {
    key: 'runs',
    label: 'Month-end Runs',
    icon: 'solar:calendar-mark-broken',
    guideAnchor: 'revenue.tab.runs',
    component: RunsWorkspaceTab,
  },
  {
    key: 'dni',
    label: 'Delivered, Not Invoiced',
    icon: 'solar:delivery-broken',
    guideAnchor: 'revenue.tab.dni',
    component: DniWorkspaceTab,
  },
  {
    key: 'profit-centers',
    label: 'Profit Centers',
    icon: 'solar:pie-chart-2-broken',
    guideAnchor: 'revenue.tab.profit-centers',
    component: ProfitCentersWorkspaceTab,
  },
];

/** Revenue: the ledger of every revenue line, deferred schedules, month-end runs, accrual base, profit centers. */
export default function RevenuePage() {
  return (
    <CrudWorkspaceHub
      config={REVENUE_CONFIG}
      tabs={REVENUE_TABS}
      tabKey="tab"
      defaultTab="ledger"
      preserveParams={['company']}
      companyScope={REVENUE_COMPANY_SCOPE}
    />
  );
}
