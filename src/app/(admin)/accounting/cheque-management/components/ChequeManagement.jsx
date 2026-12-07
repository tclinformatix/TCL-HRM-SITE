'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CardTabs,
  guideAnchor,
  showToast,
  useCompanySolver,
  useTabNavigation,
  useUrlFilter,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ChequeTableSection from './ChequeTableSection';
import ChequeBookTableSection from './ChequeBookTableSection';
import DepositSlipTableSection from './DepositSlipTableSection';
import PrintTemplatesTab from './PrintTemplatesTab';
import { chequeApi } from '../utils/chequeApi';
import { toArray } from '../utils/helper';
import { CHEQUE_MANAGEMENT_CONFIG } from '../config/module.config';

const TAB_RESET_KEYS = ['page', 'page_size', 'search', 'direction', 'status'];

const ChequeManagement = ({ uiPermissions, showAlert = showToast }) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const {
    companies,
    companyId,
    loading: initLoading,
  } = useCompanySolver({
    utilsApi: () => chequeApi.lookups.companies(),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const bankAccount = searchParams.get('bank') || '';

  const { data: bankAccountsRes } = useQuery({
    queryKey: ['cheque-mgmt-bank-accounts', companyId],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: () => chequeApi.lookups.bankAccounts(companyId),
  });

  const bankAccounts = useMemo(
    () => toArray(bankAccountsRes?.bank_accounts),
    [bankAccountsRes?.bank_accounts]
  );

  const bankAccountOptions = useMemo(
    () =>
      bankAccounts.map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );

  const tabs = useMemo(
    () => [
      {
        eventKey: 'register',
        label: 'Cheque Register',
        icon: 'solar:bill-list-broken',
        visible: uiPermissions.register.canView,
      },
      {
        eventKey: 'pdc',
        label: 'PDC Register',
        icon: 'solar:calendar-mark-broken',
        visible: uiPermissions.pdc.canView,
      },
      {
        eventKey: 'books',
        label: 'Cheque Books',
        icon: 'solar:notebook-broken',
        visible: uiPermissions.books.canView,
      },
      {
        eventKey: 'slips',
        label: 'Deposit Slips',
        icon: 'solar:bill-check-broken',
        visible: uiPermissions.slips.canView,
      },
      {
        eventKey: 'templates',
        label: 'Print Templates',
        icon: 'solar:ruler-pen-broken',
        visible: uiPermissions.templates.canView,
      },
    ],
    [
      uiPermissions.register.canView,
      uiPermissions.pdc.canView,
      uiPermissions.books.canView,
      uiPermissions.slips.canView,
      uiPermissions.templates.canView,
    ]
  );

  const firstAuthorizedTab = useMemo(
    () => tabs.find((t) => t.visible)?.eventKey || 'register',
    [tabs]
  );

  const { activeTab, setTab: setActiveTab } = useTabNavigation('tab', firstAuthorizedTab, {
    preserveParams: ['company', 'bank'],
  });

  const lastTabRef = useRef(activeTab);
  useEffect(() => {
    if (lastTabRef.current !== activeTab) {
      lastTabRef.current = activeTab;
      patchUrl({}, TAB_RESET_KEYS);
    }
  }, [activeTab, patchUrl]);

  const onCompany = useCallback(
    (value) => patchUrl({ company: value, bank: '' }, TAB_RESET_KEYS),
    [patchUrl]
  );
  const onBank = useCallback(
    (value) => patchUrl({ bank: value }, TAB_RESET_KEYS),
    [patchUrl]
  );

  if (initLoading) {
    return (
      <LoadingComponent
        subName={CHEQUE_MANAGEMENT_CONFIG.subName}
        title={CHEQUE_MANAGEMENT_CONFIG.title}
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
    showAlert,
  };

  return (
    <div {...guideAnchor('cheque-management.tabs')}>
      <CardTabs
        tabs={tabs}
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k || firstAuthorizedTab)}
      />

      {activeTab === 'register' && uiPermissions.register.canView ? (
        <ChequeTableSection
          mode="register"
          {...shared}
          uiPermissions={uiPermissions.register}
        />
      ) : activeTab === 'pdc' && uiPermissions.pdc.canView ? (
        <ChequeTableSection mode="pdc" {...shared} uiPermissions={uiPermissions.pdc} />
      ) : activeTab === 'books' && uiPermissions.books.canView ? (
        <ChequeBookTableSection {...shared} uiPermissions={uiPermissions.books} />
      ) : activeTab === 'slips' && uiPermissions.slips.canView ? (
        <DepositSlipTableSection {...shared} uiPermissions={uiPermissions.slips} />
      ) : activeTab === 'templates' && uiPermissions.templates.canView ? (
        <PrintTemplatesTab {...shared} uiPermissions={uiPermissions.templates} />
      ) : null}
    </div>
  );
};

export default ChequeManagement;
