'use client';

import React from 'react';
import { ReportHubPage } from '@/core';
import { ACCOUNTING_REPORTS_CONFIG } from './config/module.config';
import { accountingReportApi } from './utils/accountingReportApi';
import AccountMovementTab from './explorer/components/AccountMovementTab';

const AccountMovementExplorer = ({ can }) => (
  <AccountMovementTab uiPermissions={{ canExport: Boolean(can?.export) }} />
);

const INTERACTIVE_GROUP = {
  key: 'interactive',
  label: 'Interactive Explorers',
  description: 'Drill-down views for investigating a balance line by line, down to the voucher.',
  icon: 'solar:magnifer-broken',
  reports: [
    {
      slug: 'explorer-account-movement',
      title: 'Account Movement Explorer',
      subtitle: 'Balance → sub-accounts → journal lines → voucher',
      description:
        'Open any account and walk down its children to the postings behind a balance, then into the voucher itself. Use the General Ledger report when you want the same detail as a document.',
      icon: 'solar:magnifer-zoom-in-broken',
      interactive: AccountMovementExplorer,
    },
  ],
};

export default function AccountingReportsPage() {
  return (
    <ReportHubPage
      config={ACCOUNTING_REPORTS_CONFIG}
      reportApi={accountingReportApi}
      interactiveGroup={INTERACTIVE_GROUP}
    />
  );
}
