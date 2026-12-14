'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, CrudWorkspaceHub, useCrudList } from '@/core';
import {
  operationLogApi,
  productionIssueApi,
  productionReceiptApi,
} from '@/components/production/productionApi';
import {
  EXECUTION_VIEW_CONFIGS,
  PRODUCTION_EXECUTION_CONFIG,
} from './config/module.config';
import { useProductionExecutionTableConfig } from './hooks/useProductionExecutionTableConfig';

const ORDERS_BASE = '/production-management/production-orders';
const RECEIPTS_BASE = '/production-management/production-execution/receipts';

const VIEW_SPECS = {
  issues: {
    config: EXECUTION_VIEW_CONFIGS.issues,
    api: productionIssueApi,
    tableTitle: 'All Issues & Returns',
    pathFor: (r, company) =>
      `${ORDERS_BASE}/${r.order}${company ? `?company=${company}` : ''}`,
  },
  logs: {
    config: EXECUTION_VIEW_CONFIGS.logs,
    api: operationLogApi,
    tableTitle: 'All Operation Logs',
    pathFor: (r, company) =>
      `${ORDERS_BASE}/${r.order}${company ? `?company=${company}` : ''}`,
  },
  receipts: {
    config: EXECUTION_VIEW_CONFIGS.receipts,
    api: productionReceiptApi,
    tableTitle: 'All Production Receipts',
    pathFor: (r, company) =>
      `${RECEIPTS_BASE}/${r.id}${company ? `?company=${company}` : ''}`,
  },
};

function ExecutionViewList({ view }) {
  const router = useRouter();
  const spec = VIEW_SPECS[view] || VIEW_SPECS.issues;
  const crud = useCrudList(spec.config, spec.api);
  const { columns } = useProductionExecutionTableConfig(view);

  const navigate = (row) => {
    router.push(spec.pathFor(row, crud.company));
  };

  return (
    <CrudListPage
      title={false}
      config={spec.config}
      crud={crud}
      columns={columns}
      onRowClick={navigate}
      onView={navigate}
      tableProps={{
        title: spec.tableTitle,
        getRowUrl: (row) => spec.pathFor(row, crud.company),
        getRowHref: (row) => spec.pathFor(row, crud.company),
      }}
    />
  );
}

function IssuesExecutionTab() {
  return <ExecutionViewList view="issues" />;
}

function LogsExecutionTab() {
  return <ExecutionViewList view="logs" />;
}

function ReceiptsExecutionTab() {
  return <ExecutionViewList view="receipts" />;
}

const PRODUCTION_EXECUTION_TABS = [
  {
    key: 'issues',
    label: 'Issues & Returns',
    icon: 'solar:box-minimalistic-broken',
    component: IssuesExecutionTab,
  },
  {
    key: 'logs',
    label: 'Operation Logs',
    icon: 'solar:clock-circle-broken',
    component: LogsExecutionTab,
  },
  {
    key: 'receipts',
    label: 'Receipts',
    icon: 'solar:inbox-in-broken',
    component: ReceiptsExecutionTab,
  },
];

export default function ProductionExecutionPage() {
  return (
    <CrudWorkspaceHub
      config={PRODUCTION_EXECUTION_CONFIG}
      tabs={PRODUCTION_EXECUTION_TABS}
      tabKey="view"
      defaultTab="issues"
      preserveParams={['company', 'company_id']}
      clearOnTabChange={['kind', 'status', 'page', 'search']}
      bodyClassName="p-0"
    />
  );
}
