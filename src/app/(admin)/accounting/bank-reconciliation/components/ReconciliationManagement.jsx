'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CardTabs,
  guideAnchor,
  useCompanySolver,
  useTabNavigation,
  useUrlFilter,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ManualReconcileSection from './ManualReconcileSection';
import StatementTableSection from './StatementTableSection';
import ReconciliationTableSection from './ReconciliationTableSection';
import { reconciliationApi } from '../utils/reconciliationApi';
import { BANK_RECONCILIATION_CONFIG } from '../config/module.config';

const TAB_FILTER_KEYS = [
  'page',
  'page_size',
  'search',
  'status',
  'from_date',
  'to_date',
  'pending_only',
];

const ReconciliationManagement = ({ uiPermissions }) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const {
    companies,
    companyId,
    loading: initLoading,
  } = useCompanySolver({
    utilsApi: () => reconciliationApi.lookups.utils(),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const bankAccount = searchParams.get('bank') || '';

  const { data: companyUtils } = useQuery({
    queryKey: ['bank-reconciliation-utils', companyId],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: () => reconciliationApi.lookups.utils(companyId),
  });

  const bankAccounts = useMemo(
    () => companyUtils?.bank_accounts || [],
    [companyUtils?.bank_accounts]
  );

  const bankStatementStatuses = useMemo(
    () => companyUtils?.bank_statement_status || {},
    [companyUtils?.bank_statement_status]
  );

  const { reconcileEntry, bankStatements, reconciliations } = uiPermissions;

  const tabs = useMemo(
    () => [
      {
        eventKey: 'manual',
        label: 'Reconcile Entry',
        icon: 'solar:checklist-broken',
        visible: Boolean(reconcileEntry?.view),
      },
      {
        eventKey: 'statements',
        label: 'Bank Statements',
        icon: 'solar:document-text-broken',
        visible: Boolean(bankStatements?.view),
      },
      {
        eventKey: 'recons',
        label: 'Reconciliations',
        icon: 'solar:checklist-minimalistic-broken',
        visible: Boolean(reconciliations?.view),
      },
    ],
    [reconcileEntry?.view, bankStatements?.view, reconciliations?.view]
  );

  const defaultTab = tabs.find((t) => t.visible)?.eventKey || 'manual';
  const { activeTab, setTab: setActiveTab } = useTabNavigation('tab', defaultTab, {
    preserveParams: ['company', 'bank'],
  });

  const lastTabRef = useRef(activeTab);
  useEffect(() => {
    if (lastTabRef.current !== activeTab) {
      lastTabRef.current = activeTab;
      patchUrl({}, TAB_FILTER_KEYS);
    }
  }, [activeTab, patchUrl]);

  const bankAccountOptions = useMemo(
    () =>
      bankAccounts.map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );

  const onCompany = useCallback(
    (v) => patchUrl({ company: v, bank: '' }, TAB_FILTER_KEYS),
    [patchUrl]
  );
  const onBank = useCallback(
    (v) => patchUrl({ bank: v }, TAB_FILTER_KEYS),
    [patchUrl]
  );

  if (initLoading) {
    return (
      <LoadingComponent
        subName={BANK_RECONCILIATION_CONFIG.subName}
        title={BANK_RECONCILIATION_CONFIG.title}
        message="Loading companies…"
      />
    );
  }

  const shared = {
    companyId,
    companies,
    onCompany,
    bankAccount,
    bankAccounts,
    bankAccountOptions,
    onBank,
    bankStatementStatuses,
    uiPermissions,
  };

  return (
    <div {...guideAnchor('bank-reconciliation.tabs')}>
      <CardTabs
        tabs={tabs}
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k || defaultTab)}
      />
      {activeTab === 'manual' && reconcileEntry?.view ? (
        <ManualReconcileSection {...shared} />
      ) : activeTab === 'statements' && bankStatements?.view ? (
        <StatementTableSection {...shared} />
      ) : activeTab === 'recons' && reconciliations?.view ? (
        <ReconciliationTableSection {...shared} />
      ) : null}
    </div>
  );
};

export default ReconciliationManagement;
