'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import {
  BackButton,
  CardTabs,
  ModuleGuard,
  PageTitle,
  guideAnchor,
  useCompanySolver,
  useFeaturePermissions,
  useTabNavigation,
  useUrlFilter,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { bankApi } from './utils/bankApi';
import {
  BANK_ACCOUNTS_CONFIG,
  BANK_MANAGEMENT_CONFIG,
} from './config/module.config';
import BankTab from './components/BankTab';
import BankAccountTab from './components/BankAccountTab';

const BankManagementPage = () => {
  const patchUrl = useUrlFilter();

  const { loading: banksPermLoading, can: canBanks } = useFeaturePermissions(
    BANK_MANAGEMENT_CONFIG,
    BANK_MANAGEMENT_CONFIG.listPermissions
  );
  const { loading: accountsPermLoading, can: canAccounts } = useFeaturePermissions(
    BANK_ACCOUNTS_CONFIG,
    BANK_ACCOUNTS_CONFIG.listPermissions
  );

  const {
    companies,
    companyId: selectedCompany,
    loading: initLoading,
  } = useCompanySolver({
    utilsApi: () => bankApi.getCompanies(),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const permissionsLoading = banksPermLoading || accountsPermLoading;

  const uiPermissions = useMemo(
    () => ({
      banks: {
        canView: Boolean(canBanks.view),
        canCreate: Boolean(canBanks.create),
        canUpdate: Boolean(canBanks.update),
        canDelete: Boolean(canBanks.delete),
        canAuditView: Boolean(canBanks.auditView),
        canAuditViewModel: Boolean(canBanks.auditViewModel),
      },
      accounts: {
        canView: Boolean(canAccounts.view),
        canCreate: Boolean(canAccounts.create),
        canUpdate: Boolean(canAccounts.update),
        canDelete: Boolean(canAccounts.delete),
        canAuditView: Boolean(canAccounts.auditView),
        canAuditViewModel: Boolean(canAccounts.auditViewModel),
      },
    }),
    [canBanks, canAccounts]
  );

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.banks.canView) return 'banks';
    if (uiPermissions.accounts.canView) return 'accounts';
    return 'banks';
  }, [uiPermissions]);

  const { activeTab, setTab: setActiveTab } = useTabNavigation('tab', firstAuthorizedTab, {
    preserveParams: ['company'],
  });

  const lastTabRef = useRef(activeTab);
  const carryFiltersRef = useRef(false);

  useEffect(() => {
    if (lastTabRef.current !== activeTab) {
      lastTabRef.current = activeTab;
      if (carryFiltersRef.current) {
        carryFiltersRef.current = false;
        return;
      }
      patchUrl({}, ['page', 'page_size', 'search', 'bank', 'status']);
    }
  }, [activeTab, patchUrl]);

  const openBankAccounts = useCallback(
    (bank) => {
      if (!bank?.id) return;
      carryFiltersRef.current = true;
      patchUrl({ tab: 'accounts', bank: String(bank.id), page: '1' }, ['search', 'status']);
    },
    [patchUrl]
  );

  const handleCompanyChange = useCallback(
    (value) => {
      patchUrl({ company: value }, ['page', 'page_size', 'search', 'bank', 'status']);
    },
    [patchUrl]
  );

  const tabs = useMemo(
    () => [
      {
        eventKey: 'banks',
        label: 'Banks',
        icon: 'solar:buildings-2-broken',
        visible: uiPermissions.banks.canView,
      },
      {
        eventKey: 'accounts',
        label: 'Bank Accounts',
        icon: 'solar:card-2-broken',
        visible: uiPermissions.accounts.canView,
      },
    ],
    [uiPermissions.banks.canView, uiPermissions.accounts.canView]
  );

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName={BANK_MANAGEMENT_CONFIG.subName}
        title={BANK_MANAGEMENT_CONFIG.title}
        message="Checking permissions..."
      />
    );
  }

  const hasAnyView = uiPermissions.banks.canView || uiPermissions.accounts.canView;

  return (
    <ModuleGuard config={BANK_MANAGEMENT_CONFIG} can={{ view: hasAnyView }}>
      <PageTitle
        subName={BANK_MANAGEMENT_CONFIG.subName}
        title={BANK_MANAGEMENT_CONFIG.title}
        actions={
          activeTab !== 'banks' && uiPermissions.banks.canView ? (
            <BackButton onClick={() => setActiveTab('banks')} text="Back to Banks" />
          ) : null
        }
      />

      <Row>
        <Col xl={12}>
          <Card className="border shadow-sm" {...guideAnchor('bank-management.tabs')}>
            <CardTabs
              tabs={tabs}
              activeKey={activeTab}
              onSelect={(k) => setActiveTab(k || firstAuthorizedTab)}
            />
            <CardBody className="p-0">
              {activeTab === 'banks' && uiPermissions.banks.canView ? (
                <Suspense
                  fallback={
                    <LoadingComponent subName="Accounting" title="Banks" message="Loading..." />
                  }
                >
                  <BankTab
                    companyId={selectedCompany}
                    companies={companies}
                    onCompanyChange={handleCompanyChange}
                    uiPermissions={uiPermissions.banks}
                    onOpenAccounts={uiPermissions.accounts.canView ? openBankAccounts : null}
                  />
                </Suspense>
              ) : activeTab === 'accounts' && uiPermissions.accounts.canView ? (
                <Suspense
                  fallback={
                    <LoadingComponent
                      subName="Accounting"
                      title="Bank Accounts"
                      message="Loading..."
                    />
                  }
                >
                  <BankAccountTab
                    companyId={selectedCompany}
                    companies={companies}
                    onCompanyChange={handleCompanyChange}
                    uiPermissions={uiPermissions.accounts}
                  />
                </Suspense>
              ) : null}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </ModuleGuard>
  );
};

export default BankManagementPage;
