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
import ChequeTableSection from './components/ChequeTableSection';
import ChequeBookTableSection from './components/ChequeBookTableSection';
import DepositSlipTableSection from './components/DepositSlipTableSection';
import PrintTemplatesTab from './components/PrintTemplatesTab';
import { chequeApi } from './utils/chequeApi';
import { useChequeBankAccounts } from './hooks/useChequeBankAccounts';
import {
  CHEQUE_BOOK_CONFIG,
  CHEQUE_MANAGEMENT_CONFIG,
  DEPOSIT_SLIP_CONFIG,
  PDC_REGISTER_CONFIG,
  PRINT_TEMPLATES_CONFIG,
} from './config/module.config';
import { readDropdownVal } from '../_shared/accountingApiUtils';

const TAB_RESET_KEYS = ['page', 'page_size', 'search', 'direction', 'status'];
const COMPANY_CLEAR_KEYS = ['bank', ...TAB_RESET_KEYS];
const PRESERVE_PARAMS = ['company', 'bank'];

const ChequeBankAccountScopeCol = ({ companyId }) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const bankAccount = searchParams.get('bank') || '';
  const { bankAccountOptions } = useChequeBankAccounts(companyId);

  const handleBankChange = useCallback(
    (e) => {
      patchUrl({ bank: readDropdownVal(e) }, TAB_RESET_KEYS);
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

const ChequeManagementPage = () => {
  const companyScope = useMemo(
    () => ({
      utilsApi: () => chequeApi.lookups.companies(),
      urlKey: 'company',
      autoSelectFirst: true,
      syncUrl: true,
      required: true,
      showSelector: true,
      clearParamsOnChange: COMPANY_CLEAR_KEYS,
      emptyTitle: 'Select a Company',
      emptyMessage: 'Choose a company above to manage cheques, books, deposit slips, and templates.',
    }),
    []
  );

  const tabs = useMemo(
    () => [
      {
        key: 'register',
        label: 'Cheque Register',
        icon: 'solar:bill-list-broken',
        feature: FEATURE_KEYS.CHEQUE_MANAGEMENT,
        permissions: CHEQUE_MANAGEMENT_CONFIG.listPermissions,
        component: ChequeTableSection,
        props: { mode: 'register' },
      },
      {
        key: 'pdc',
        label: 'PDC Register',
        icon: 'solar:calendar-mark-broken',
        feature: FEATURE_KEYS.PDC_REGISTER,
        permissions: PDC_REGISTER_CONFIG.listPermissions,
        component: ChequeTableSection,
        props: { mode: 'pdc' },
      },
      {
        key: 'books',
        label: 'Cheque Books',
        icon: 'solar:notebook-broken',
        feature: FEATURE_KEYS.CHEQUE_BOOK,
        permissions: CHEQUE_BOOK_CONFIG.listPermissions,
        component: ChequeBookTableSection,
      },
      {
        key: 'slips',
        label: 'Deposit Slips',
        icon: 'solar:bill-check-broken',
        feature: FEATURE_KEYS.DEPOSIT_SLIP,
        permissions: DEPOSIT_SLIP_CONFIG.listPermissions,
        component: DepositSlipTableSection,
      },
      {
        key: 'templates',
        label: 'Print Templates',
        icon: 'solar:ruler-pen-broken',
        feature: FEATURE_KEYS.PRINT_TEMPLATES,
        permissions: PRINT_TEMPLATES_CONFIG.listPermissions,
        component: PrintTemplatesTab,
      },
    ],
    []
  );

  return (
    <CrudWorkspaceHub
      config={CHEQUE_MANAGEMENT_CONFIG}
      tabs={tabs}
      defaultTab="register"
      preserveParams={PRESERVE_PARAMS}
      clearOnTabChange={TAB_RESET_KEYS}
      companyScope={companyScope}
      scopeBarExtra={(ctx) =>
        ctx.activeTab !== 'templates' ? (
          <ChequeBankAccountScopeCol companyId={ctx.companyId} />
        ) : null
      }
    />
  );
};

export default ChequeManagementPage;
