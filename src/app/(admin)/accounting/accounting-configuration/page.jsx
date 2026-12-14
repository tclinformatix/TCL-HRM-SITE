'use client';

import React, { useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardBody } from 'react-bootstrap';
import {
  CrudWorkspaceHub,
  FEATURE_KEYS,
  IconifyIcon,
  showToast,
  useWorkspaceScope,
} from '@/core';
import { accountingUtilityApi } from './utils/accountingConfigApi';
import { useSetupStatus } from './hooks/useSetupStatus';
import { ACCOUNTING_CONFIGURATION_CONFIG } from './config/module.config';
import { STEPS, getStepByKey } from './config/steps';
import SetupOverview from './components/SetupOverview';
import ConfigPanel from './shared/ConfigPanel';

const CLEAR_ON_STEP_CHANGE = ['page', 'page_size', 'search'];
const CLEAR_ON_COMPANY_CHANGE = ['step', 'page', 'page_size', 'search'];
const PRESERVE_PARAMS = ['company'];

const HUB_TABS = [
  {
    key: 'overview',
    label: 'Setup Overview',
    icon: 'solar:checklist-minimalistic-broken',
    feature: FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
  },
  ...STEPS.map((step) => ({
    key: step.key,
    label: step.title,
    icon: step.icon,
    feature: step.permissionFeature || FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    external: Boolean(step.external),
    href: step.href,
  })),
];

const AccountingSetupWorkspace = () => {
  const router = useRouter();
  const {
    companyId,
    companies,
    setCompanyId,
    activeTab,
    navigateTab,
    setActiveTab,
    canByFeature,
    uiPermissions,
  } = useWorkspaceScope();

  const activeStep = activeTab && activeTab !== 'overview' ? getStepByKey(activeTab) : null;

  const {
    statuses,
    loading: statusLoading,
    refresh,
    doneCount,
    totalRequired,
  } = useSetupStatus(companyId, canByFeature);

  const companyOptions = useMemo(
    () =>
      (companies || []).map((c) => ({
        value: String(c.id),
        label: c.company_name || c.name || String(c.id),
      })),
    [companies]
  );

  const showAlert = useCallback((message, type = 'success') => {
    showToast(
      message,
      type === 'danger' ? 'danger' : type === 'warning' ? 'warning' : 'success'
    );
  }, []);

  // Redirect direct deep-links to external standalone modules (Chart of Accounts, Journals)
  useEffect(() => {
    if (activeStep?.external && activeStep.href) {
      const q = companyId ? `?company=${encodeURIComponent(companyId)}` : '';
      router.replace(`${activeStep.href}${q}`);
    }
  }, [activeStep, companyId, router]);

  const handleOpenStep = useCallback(
    (step) => {
      if (!step) return;
      if (step.external && step.href) {
        const q = companyId ? `?company=${encodeURIComponent(companyId)}` : '';
        router.push(`${step.href}${q}`);
        return;
      }
      navigateTab(step.key);
    },
    [companyId, navigateTab, router]
  );

  const handleBackToOverview = useCallback(() => {
    setActiveTab('overview');
    refresh();
  }, [setActiveTab, refresh]);

  if (activeStep?.Component) {
    const StepComponent = activeStep.Component;
    return (
      <ConfigPanel
        step={activeStep}
        state={statuses[activeStep.key]}
        onBack={handleBackToOverview}
      >
        {statuses[activeStep.key]?.status === 'permission-denied' ? (
          <Card className="border-danger-subtle bg-danger-subtle bg-opacity-10 mb-4 shadow-sm">
            <CardBody className="text-center py-5">
              <IconifyIcon icon="solar:lock-keyhole-bold" className="fs-48 text-danger mb-3" />
              <h5 className="text-danger fw-semibold">Access Denied</h5>
              <p className="text-muted mx-auto mb-0" style={{ maxWidth: '480px' }}>
                {statuses[activeStep.key]?.summary ||
                  'You do not have permission to view this section.'}
              </p>
            </CardBody>
          </Card>
        ) : (
          <StepComponent
            uiPermissions={uiPermissions}
            showAlert={showAlert}
            companyId={companyId}
            companyOptions={companyOptions}
            onCompanyChange={setCompanyId}
            onChanged={refresh}
          />
        )}
      </ConfigPanel>
    );
  }

  return (
    <SetupOverview
      statuses={statuses}
      loading={statusLoading}
      doneCount={doneCount}
      totalRequired={totalRequired}
      onOpen={handleOpenStep}
    />
  );
};

const AccountingConfigPage = () => {
  const companyScope = useMemo(
    () => ({
      utilsApi: () => accountingUtilityApi.getUtils(),
      urlKey: 'company',
      autoSelectFirst: true,
      syncUrl: true,
      required: true,
      showSelector: true,
      clearParamsOnChange: CLEAR_ON_COMPANY_CHANGE,
      emptyTitle: 'Select a Company',
      emptyMessage: 'Choose a company above to begin accounting setup.',
    }),
    []
  );

  return (
    <CrudWorkspaceHub
      config={ACCOUNTING_CONFIGURATION_CONFIG}
      tabs={HUB_TABS}
      tabKey="step"
      defaultTab="overview"
      preserveParams={PRESERVE_PARAMS}
      clearOnTabChange={CLEAR_ON_STEP_CHANGE}
      companyScope={companyScope}
    >
      {() => <AccountingSetupWorkspace />}
    </CrudWorkspaceHub>
  );
};

export default AccountingConfigPage;
