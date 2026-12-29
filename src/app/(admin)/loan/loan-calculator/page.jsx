'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  CrudWorkspaceHub,
  FEATURE_KEYS,
  guideAnchor,
  showToast,
  useModal,
} from '@/core';

import { LOAN_CALCULATOR_CONFIG } from './config/module.config';
import { loanCalculatorApi } from './utils/loanCalculatorApi';
import InstallmentTab from './tabs/installment/InstallmentTab';
import ScheduleTab from './tabs/schedule/ScheduleTab';
import EligibilityTab from './tabs/eligibility/EligibilityTab';
import SettlementTab from './tabs/settlement/SettlementTab';

// Applying for a loan goes through loan-management's API and create modal,
// and only mounts for users who hold loan-management:create.
import { loanApi } from '../loan-management/utils/loanApi';
import CreateLoanModal from '../loan-management/modals/CreateLoanModal';

const CALCULATOR_TABS = [
  { key: 'installment', label: 'Installment Calculator', icon: 'solar:calculator-broken' },
  { key: 'schedule', label: 'Amortization Schedule', icon: 'solar:calendar-broken' },
  { key: 'eligibility', label: 'Eligibility Check', icon: 'solar:user-check-broken' },
  { key: 'settlement', label: 'Early Settlement', icon: 'solar:banknote-2-broken' },
];

const WORKSPACE_FEATURES = {
  [FEATURE_KEYS.LOAN_CALCULATOR]: ['view', 'calculate'],
  [FEATURE_KEYS.LOAN_MANAGEMENT]: ['create'],
  [FEATURE_KEYS.LOAN_REPAYMENT]: ['view', 'create'],
};

/**
 * Keeps visited tab panels mounted across tab switches so entered inputs and
 * calculation results survive switching between tabs, while unvisited tabs
 * still mount lazily on first visit.
 */
function CalculatorTabPanels({
  activeTab,
  companyId,
  canCalculate,
  canApply,
  canSettle,
  onApply,
  getTabId,
  getPanelId,
}) {
  const [visitedTabs, setVisitedTabs] = useState(() => new Set([activeTab]));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  const isMounted = (key) => activeTab === key || visitedTabs.has(key);
  const panelProps = (key) => ({
    role: 'tabpanel',
    id: getPanelId?.(key),
    'aria-labelledby': getTabId?.(key),
    hidden: activeTab !== key,
    className: activeTab === key ? '' : 'd-none',
  });

  return (
    <>
      {isMounted('installment') && (
        <div
          {...panelProps('installment')}
          {...guideAnchor('loan-calculator.installment')}
        >
          <InstallmentTab canCalculate={canCalculate} />
        </div>
      )}
      {isMounted('schedule') && (
        <div
          {...panelProps('schedule')}
          {...guideAnchor('loan-calculator.schedule')}
        >
          <ScheduleTab canCalculate={canCalculate} />
        </div>
      )}
      {isMounted('eligibility') && (
        <div
          {...panelProps('eligibility')}
          {...guideAnchor('loan-calculator.eligibility')}
        >
          <EligibilityTab
            companyId={companyId}
            canCalculate={canCalculate}
            canApply={canApply}
            onApply={onApply}
          />
        </div>
      )}
      {isMounted('settlement') && (
        <div
          {...panelProps('settlement')}
          {...guideAnchor('loan-calculator.settlement')}
        >
          <SettlementTab
            companyId={companyId}
            canCalculate={canCalculate}
            canSettle={canSettle}
          />
        </div>
      )}
    </>
  );
}

/**
 * Loan Calculator Page (Architecture E — Multi-Tab Workspace Hub via CrudWorkspaceHub).
 */
export default function LoanCalculatorPage() {
  const applyModal = useModal();
  const [applySeed, setApplySeed] = useState(null);
  const [applyErrors, setApplyErrors] = useState({});

  const companyScope = useMemo(
    () => ({
      utilsApi: loanCalculatorApi.getUtils,
      autoSelectFirst: true,
      syncUrl: true,
      required: false,
      label: 'Company',
    }),
    []
  );

  const applyMutation = useMutation({
    mutationFn: (payload) => loanApi.create(payload),
    onSuccess: (res) => {
      showToast(
        res?.detail || res?.message || 'Loan application created successfully.',
        'success'
      );
      setApplyErrors({});
      applyModal.hide();
    },
    onError: (err) => {
      const serverErrors = err?.response?.data || err?.data;
      if (serverErrors && typeof serverErrors === 'object' && !Array.isArray(serverErrors)) {
        setApplyErrors(serverErrors);
      }
      showToast(err?.message || 'Failed to create the loan application.', 'danger');
    },
  });

  const openApplyModal = useCallback(
    (seed) => {
      setApplySeed(seed);
      setApplyErrors({});
      applyModal.show();
    },
    [applyModal]
  );

  return (
    <CrudWorkspaceHub
      config={LOAN_CALCULATOR_CONFIG}
      title={LOAN_CALCULATOR_CONFIG.title}
      subName="Loan"
      guideId={LOAN_CALCULATOR_CONFIG.guideId}
      features={WORKSPACE_FEATURES}
      companyScope={companyScope}
      tabs={CALCULATOR_TABS}
      tabKey="tab"
      defaultTab="installment"
      preserveParams={['company', 'company_id']}
      cardClassName="border-0 shadow-sm mb-3"
      afterTabs={({ canByFeature }) =>
        canByFeature?.[FEATURE_KEYS.LOAN_MANAGEMENT]?.create ? (
          <CreateLoanModal
            show={applyModal.open}
            onHide={applyModal.hide}
            onSubmit={(payload) => applyMutation.mutate(payload)}
            submitting={applyMutation.isPending}
            formErrors={applyErrors}
            initialValues={applySeed}
          />
        ) : null
      }
    >
      {({ activeTab, companyId, can, canByFeature, getTabId, getPanelId }) => (
        <CalculatorTabPanels
          activeTab={activeTab}
          companyId={companyId}
          canCalculate={Boolean(can?.calculate)}
          canApply={Boolean(canByFeature?.[FEATURE_KEYS.LOAN_MANAGEMENT]?.create)}
          canSettle={Boolean(
            canByFeature?.[FEATURE_KEYS.LOAN_REPAYMENT]?.create &&
              canByFeature?.[FEATURE_KEYS.LOAN_REPAYMENT]?.view
          )}
          onApply={openApplyModal}
          getTabId={getTabId}
          getPanelId={getPanelId}
        />
      )}
    </CrudWorkspaceHub>
  );
}
