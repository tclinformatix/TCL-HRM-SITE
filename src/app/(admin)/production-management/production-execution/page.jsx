'use client';

import React, { useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CardTabs,
  CrudListPage,
  PageTitle,
  useCrudList,
  useUrlFilter,
} from '@/core';
import {
  operationLogApi,
  productionIssueApi,
  productionReceiptApi,
} from '@/components/production/productionApi';
import { EXECUTION_VIEW_CONFIGS } from './config/module.config';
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

export default function ProductionExecutionPage() {
  const searchParams = useSearchParams();
  const view = searchParams.get('view') || 'issues';
  const patchUrl = useUrlFilter();

  const tabs = useMemo(
    () => [
      {
        eventKey: 'issues',
        label: 'Issues & Returns',
        icon: 'solar:box-minimalistic-broken',
      },
      {
        eventKey: 'logs',
        label: 'Operation Logs',
        icon: 'solar:clock-circle-broken',
      },
      {
        eventKey: 'receipts',
        label: 'Receipts',
        icon: 'solar:inbox-in-broken',
      },
    ],
    []
  );

  return (
    <>
      <PageTitle title="Production Execution" />
      <div className="mb-3">
        <CardTabs
          activeKey={VIEW_SPECS[view] ? view : 'issues'}
          onSelect={(key) => patchUrl({ view: key, kind: '', status: '' })}
          tabs={tabs}
        />
      </div>
      <ExecutionViewList
        key={VIEW_SPECS[view] ? view : 'issues'}
        view={VIEW_SPECS[view] ? view : 'issues'}
      />
    </>
  );
}
