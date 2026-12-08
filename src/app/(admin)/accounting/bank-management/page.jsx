'use client';

import React, { useMemo } from 'react';
import { BackButton, CrudWorkspaceHub, FEATURE_KEYS } from '@/core';
import { bankApi } from './utils/bankApi';
import {
  BANK_ACCOUNTS_CONFIG,
  BANK_MANAGEMENT_CONFIG,
} from './config/module.config';
import BankTab from './components/BankTab';
import BankAccountTab from './components/BankAccountTab';

const CLEAR_ON_CHANGE = ['page', 'page_size', 'search', 'bank', 'status'];
const PRESERVE_PARAMS = ['company'];

const BankManagementPage = () => {
  const companyScope = useMemo(
    () => ({
      utilsApi: () => bankApi.getCompanies(),
      urlKey: 'company',
      autoSelectFirst: true,
      syncUrl: true,
      required: true,
      showSelector: true,
      clearParamsOnChange: CLEAR_ON_CHANGE,
      emptyTitle: 'Select a Company',
      emptyMessage: 'Choose a company above to view and manage its banks and bank accounts.',
    }),
    []
  );

  const tabs = useMemo(
    () => [
      {
        key: 'banks',
        label: 'Banks',
        icon: 'solar:buildings-2-broken',
        feature: FEATURE_KEYS.BANK_MANAGEMENT,
        permissions: BANK_MANAGEMENT_CONFIG.listPermissions,
        component: BankTab,
      },
      {
        key: 'accounts',
        label: 'Bank Accounts',
        icon: 'solar:card-2-broken',
        feature: FEATURE_KEYS.BANK_ACCOUNTS,
        permissions: BANK_ACCOUNTS_CONFIG.listPermissions,
        component: BankAccountTab,
      },
    ],
    []
  );

  return (
    <CrudWorkspaceHub
      config={BANK_MANAGEMENT_CONFIG}
      tabs={tabs}
      defaultTab="banks"
      preserveParams={PRESERVE_PARAMS}
      clearOnTabChange={CLEAR_ON_CHANGE}
      companyScope={companyScope}
      titleActions={(ctx) =>
        ctx.activeTab !== 'banks' && ctx.canByFeature?.[FEATURE_KEYS.BANK_MANAGEMENT]?.view ? (
          <BackButton onClick={() => ctx.setActiveTab('banks')} text="Back to Banks" />
        ) : null
      }
    />
  );
};

export default BankManagementPage;
