'use client';

import React, { useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Col } from 'react-bootstrap';
import {
  CrudWorkspaceHub,
  FEATURE_KEYS,
  UniversalSearchableDropdown,
  useUrlFilter,
} from '@/core';
import ManualReconcileSection from './components/ManualReconcileSection';
import StatementTableSection from './components/StatementTableSection';
import ReconciliationTableSection from './components/ReconciliationTableSection';
import { reconciliationApi } from './utils/reconciliationApi';
import { useReconciliationLookups } from './hooks/useReconciliationLookups';
import {
  BANK_RECONCILIATION_CONFIG,
  BANK_STATEMENTS_CONFIG,
  RECONCILE_ENTRY_CONFIG,
  RECONCILIATIONS_CONFIG,
} from './config/module.config';
import { readDropdownVal } from '../_shared/accountingApiUtils';

const TAB_FILTER_KEYS = [
  'page',
  'page_size',
  'search',
  'status',
  'from_date',
  'to_date',
  'pending_only',
];

const COMPANY_CLEAR_KEYS = ['bank', ...TAB_FILTER_KEYS];
const PRESERVE_PARAMS = ['company', 'bank'];

const BankAccountScopeCol = ({ companyId }) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const bankAccount = searchParams.get('bank') || '';
  const { bankAccountOptions } = useReconciliationLookups(companyId);

  const handleBankChange = useCallback(
    (e) => {
      patchUrl({ bank: readDropdownVal(e) }, TAB_FILTER_KEYS);
    },
    [patchUrl]
  );

  return (
    <Col xs={12} sm={6} md={4} lg={4} className="d-flex">
      <UniversalSearchableDropdown
        className="h-100 w-100 d-flex flex-column"
        label="Bank Account"
        options={bankAccountOptions}
        value={bankAccount}
        onChange={handleBankChange}
        placeholder="All bank accounts"
        showIcon={false}
        disabled={!companyId}
        isClearable
      />
    </Col>
  );
};

const BankReconciliationPage = () => {
  const companyScope = useMemo(
    () => ({
      utilsApi: () => reconciliationApi.lookups.utils(),
      urlKey: 'company',
      autoSelectFirst: true,
      syncUrl: true,
      required: true,
      showSelector: true,
      clearParamsOnChange: COMPANY_CLEAR_KEYS,
      emptyTitle: 'Select a Company',
      emptyMessage: 'Choose a company above to reconcile vouchers and bank statements.',
    }),
    []
  );

  const tabs = useMemo(
    () => [
      {
        key: 'manual',
        label: 'Reconcile Entry',
        icon: 'solar:checklist-broken',
        feature: FEATURE_KEYS.RECONCILE_ENTRY,
        permissions: RECONCILE_ENTRY_CONFIG.listPermissions,
        component: ManualReconcileSection,
      },
      {
        key: 'statements',
        label: 'Bank Statements',
        icon: 'solar:document-text-broken',
        feature: FEATURE_KEYS.BANK_STATEMENTS,
        permissions: BANK_STATEMENTS_CONFIG.listPermissions,
        component: StatementTableSection,
      },
      {
        key: 'recons',
        label: 'Reconciliations',
        icon: 'solar:checklist-minimalistic-broken',
        feature: FEATURE_KEYS.RECONCILIATIONS,
        permissions: RECONCILIATIONS_CONFIG.listPermissions,
        component: ReconciliationTableSection,
      },
    ],
    []
  );

  return (
    <CrudWorkspaceHub
      config={BANK_RECONCILIATION_CONFIG}
      tabs={tabs}
      defaultTab="manual"
      preserveParams={PRESERVE_PARAMS}
      clearOnTabChange={TAB_FILTER_KEYS}
      companyScope={companyScope}
      scopeBarExtra={(ctx) => <BankAccountScopeCol companyId={ctx.companyId} />}
    />
  );
};

export default BankReconciliationPage;
