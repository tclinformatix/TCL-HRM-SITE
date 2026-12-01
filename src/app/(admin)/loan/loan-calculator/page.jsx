'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ModuleGuard,
  CrudTabs,
  useFeaturePermissions,
  useCompanySolver,
  useModal,
  showToast,
  guideAnchor,
  FEATURE_KEYS,
} from '@/core';
import PageTitle from '@/components/ui/PageTitle';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import useOpt from '@/hooks/useOpt';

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

const LOAN_CREATE_PERM_CONFIG = {
  featureName: FEATURE_KEYS.LOAN_MANAGEMENT,
  actions: ['create'],
};

const CALCULATOR_TABS = [
  { key: 'installment', label: 'Installment Calculator', icon: 'solar:calculator-broken' },
  { key: 'schedule', label: 'Amortization Schedule', icon: 'solar:calendar-broken' },
  { key: 'eligibility', label: 'Eligibility Check', icon: 'solar:user-check-broken' },
  { key: 'settlement', label: 'Early Settlement', icon: 'solar:banknote-2-broken' },
];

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
  onApply,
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

  return (
    <>
      {isMounted('installment') && (
        <div
          className={activeTab === 'installment' ? '' : 'd-none'}
          {...guideAnchor('loan-calculator.installment')}
        >
          <InstallmentTab canCalculate={canCalculate} />
        </div>
      )}
      {isMounted('schedule') && (
        <div
          className={activeTab === 'schedule' ? '' : 'd-none'}
          {...guideAnchor('loan-calculator.schedule')}
        >
          <ScheduleTab canCalculate={canCalculate} />
        </div>
      )}
      {isMounted('eligibility') && (
        <div
          className={activeTab === 'eligibility' ? '' : 'd-none'}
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
          className={activeTab === 'settlement' ? '' : 'd-none'}
          {...guideAnchor('loan-calculator.settlement')}
        >
          <SettlementTab companyId={companyId} canCalculate={canCalculate} />
        </div>
      )}
    </>
  );
}

/**
 * Loan Calculator Page
 * Multi-tab borrowing calculator powered by @/core primitives (ModuleGuard, CrudTabs,
 * useCompanySolver, RHF/Zod) and TanStack Query.
 */
export default function LoanCalculatorPage() {
  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    LOAN_CALCULATOR_CONFIG
  );
  const { can: loanCan } = useFeaturePermissions(LOAN_CREATE_PERM_CONFIG);

  // 2. Apply-for-loan modal state
  const applyModal = useModal();
  const [applySeed, setApplySeed] = useState(null);
  const [applyErrors, setApplyErrors] = useState({});

  // 3. Static Companies Lookup (TanStack Query cached)
  const { data: utilsData, isLoading: utilsLoading } = useQuery({
    queryKey: [LOAN_CALCULATOR_CONFIG.queryKey, 'utils', 'static'],
    queryFn: () => loanCalculatorApi.getUtils({ static: 'true' }),
    enabled: Boolean(can?.view),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const utilsCompanies = useMemo(
    () => (Array.isArray(utilsData?.companies) ? utilsData.companies : []),
    [utilsData]
  );

  // 4. Unified Company Context (URL-synced, auto-selects first company)
  const { companies, companyId, handleCompanyChange } = useCompanySolver({
    companies: utilsCompanies,
    syncUrl: true,
    autoSelectFirst: true,
    enabled: !utilsLoading,
  });

  const companyOptions = useOpt(companies, 'id', 'name');

  // 5. Apply-for-loan mutation via loan-management API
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
    <ModuleGuard
      config={LOAN_CALCULATOR_CONFIG}
      can={can}
      loading={permissionsLoading || (can?.view && utilsLoading)}
    >
      <PageTitle title={LOAN_CALCULATOR_CONFIG.title} />

      {companies.length > 1 && (
        <div {...guideAnchor('loan-calculator.company')}>
          <FilterContainer>
            <div className="w-100" style={{ maxWidth: '340px' }}>
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={handleCompanyChange}
              />
            </div>
          </FilterContainer>
        </div>
      )}

      <div {...guideAnchor('loan-calculator.tabs')}>
        <CrudTabs
          tabs={CALCULATOR_TABS}
          tabKey="tab"
          defaultTab="installment"
          can={can}
          cardClassName="border-0 shadow-sm mb-3"
        >
          {({ activeTab }) => (
            <CalculatorTabPanels
              activeTab={activeTab}
              companyId={companyId}
              canCalculate={Boolean(can?.calculate)}
              canApply={Boolean(loanCan?.create)}
              onApply={openApplyModal}
            />
          )}
        </CrudTabs>
      </div>

      {/* Mounted only for users who may apply: its dropdowns load from
          loan-management's utils on mount, which would 403 for anyone else. */}
      {loanCan?.create && (
        <CreateLoanModal
          show={applyModal.open}
          onHide={applyModal.hide}
          onSubmit={(payload) => applyMutation.mutate(payload)}
          submitting={applyMutation.isPending}
          formErrors={applyErrors}
          initialValues={applySeed}
        />
      )}
    </ModuleGuard>
  );
}
