'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  AnalyticsButton,
  AppButton,
  CrudListPage,
  SmoothCollapse,
  guideAnchor,
  makeSelectionColumn,
  showToast,
  useCrudList,
  useModal,
  useRowSelection,
} from '@/core';

import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from './config/module.config';
import { salaryAdvanceApi } from './utils/salaryAdvanceApi';
import { useSalaryAdvanceTableConfig } from './hooks/useSalaryAdvanceTableConfig';
import { toBulkDisburseRows } from './utils/bulkRows';
import { advancePaymentSources } from '@/utils/paymentSourceApi';

import BorrowingDashboardSection, { BORROWING_MODULES } from '@/components/borrowing/BorrowingDashboardSection';
import EmergencyOpenRecordsBanner from '@/components/payroll/EmergencyOpenRecordsBanner';
import PayPeriodStatistics from '@/components/borrowing/PayPeriodStatistics';
import CreateSalaryAdvanceModal from './modals/CreateSalaryAdvanceModal';
import DisburseModal from '@/components/accounting/DisburseModal';

// The list filter shows every pay period; the create/edit forms keep the
// recovery-eligible subset (the backend's default).
const fetchFilterUtils = (params = {}) =>
  salaryAdvanceApi.getUtils(params.pay_period === 'true' ? { ...params, all_pay_periods: 'true' } : params);

export default function SalaryAdvanceManagementPage() {
  const router = useRouter();

  const [showOverview, setShowOverview] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statistics, setStatistics] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const statsRequestIdRef = useRef(0);
  const fetchStatisticsRef = useRef(null);

  const crud = useCrudList(SALARY_ADVANCE_MANAGEMENT_CONFIG, salaryAdvanceApi, {
    defaultPageSize: 10,
    recordLabel: SALARY_ADVANCE_MANAGEMENT_CONFIG.recordLabel,
    onDeleteSuccess: () => {
      if (showStats) fetchStatisticsRef.current?.();
    },
  });

  const salaryAdvances = crud.records;
  const company = crud.company;
  const can = crud.can;
  const hasPayPeriod = Boolean(crud.filterValues?.pay_period_id);
  const statsScopeKey = `${company || ''}|${crud.filterValues?.pay_period_id || ''}|${crud.filterValues?.start_date || ''}|${crud.filterValues?.end_date || ''}`;
  const statsScopeRef = useRef(statsScopeKey);
  statsScopeRef.current = statsScopeKey;

  const fetchStatistics = useCallback(async () => {
    if (!company || !hasPayPeriod) return;
    const requestScope = statsScopeKey;
    if (statsScopeRef.current !== requestScope) return;
    const requestId = ++statsRequestIdRef.current;
    const isCurrentRequest = () =>
      statsRequestIdRef.current === requestId && statsScopeRef.current === requestScope;

    setStatsLoading(true);
    setStatsError(null);
    try {
      const data = await salaryAdvanceApi.getCompanyStatistics({
        companyId: company,
        start_date: crud.filterValues?.start_date || undefined,
        end_date: crud.filterValues?.end_date || undefined,
        pay_period_id: crud.filterValues?.pay_period_id || undefined,
      });
      if (!isCurrentRequest()) return;
      setStatistics(data);
      setStatsError(null);
    } catch (err) {
      if (!isCurrentRequest()) return;
      setStatistics(null);
      setStatsError(err?.detail || err?.message || 'Failed to load pay period statistics.');
    } finally {
      if (isCurrentRequest()) {
        setStatsLoading(false);
      }
    }
  }, [
    company,
    hasPayPeriod,
    statsScopeKey,
    crud.filterValues?.start_date,
    crud.filterValues?.end_date,
    crud.filterValues?.pay_period_id,
  ]);

  fetchStatisticsRef.current = fetchStatistics;

  useEffect(() => {
    if (showStats && hasPayPeriod) {
      setStatistics(null);
      setStatsError(null);
      fetchStatistics();
    } else {
      statsRequestIdRef.current += 1;
      setStatistics(null);
      setStatsError(null);
      setStatsLoading(false);
    }
    return () => {
      statsRequestIdRef.current += 1;
    };
  }, [showStats, hasPayPeriod, fetchStatistics]);

  const handleViewRepaymentAdvance = useCallback(
    (record) => {
      const targetId = record?.advance_id || record?.id;
      if (targetId) {
        router.push(`${SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath}/${targetId}?company_id=${company}`);
      }
    },
    [router, company]
  );

  const { columns } = useSalaryAdvanceTableConfig();

  // An advance whose period's payroll is already approved is converted to a salary
  // payment on its own page, not disbursed — the server refuses it in a batch.
  const isDisbursable = useCallback(
    (row) =>
      ['APPROVED', 'PARTIALLY_DISBURSED'].includes(String(row?.status || '').toUpperCase()) &&
      !row?.conversion?.available,
    []
  );
  const selection = useRowSelection(salaryAdvances, isDisbursable);
  const bulkDisburseModal = useModal();

  const selectionColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, {
          ineligibleTitle:
            'Only an approved or partially disbursed advance can be disbursed. One whose payroll is already approved is converted to a salary payment from its page.',
        }),
        ...columns,
      ]),
    [columns, selection]
  );

  const bulkRows = useMemo(
    () => toBulkDisburseRows(selection.validRows),
    [selection.validRows]
  );

  const crudWithFilterUtils = useMemo(
    () => ({
      ...crud,
      filterProps: {
        ...crud.filterProps,
        utilsApi: fetchFilterUtils,
      },
    }),
    [crud]
  );

  return (
    <CrudListPage
      crud={crudWithFilterUtils}
      columns={selectionColumns}
      tableTitle="Salary Advances"
      titleIcon={SALARY_ADVANCE_MANAGEMENT_CONFIG.icon}
      CreateModal={CreateSalaryAdvanceModal}
      createModalProps={{
        companies: crud.companies,
        companyId: company,
        preselectedCompany: company,
      }}
      canExport={false}
      preActions={
        <>
          <AnalyticsButton
            show={showOverview}
            onClick={() => setShowOverview((prev) => !prev)}
            label="Advance Overview"
            icon="solar:chart-square-bold"
            {...guideAnchor('salary-advance-management.overview')}
          />
          {can?.export && (
            <AppButton
              pill
              variant="outline-secondary"
              size="sm"
              icon="solar:document-text-broken"
              onClick={() =>
                router.push(`/salary/salary-advance-reports${company ? `?company=${company}` : ''}`)
              }
              className="shadow-sm transition-all"
              style={{ height: '34px', fontSize: '12px', fontWeight: '600' }}
              {...guideAnchor('salary-advance-management.reports')}
            >
              Reports Hub
            </AppButton>
          )}
          {hasPayPeriod && (
            <AnalyticsButton
              show={showStats}
              onClick={() => setShowStats((prev) => !prev)}
              label="Pay Period Detail"
              icon="solar:calculator-bold-duotone"
              {...guideAnchor('salary-advance-management.pay-period-stats')}
            />
          )}
        </>
      }
      beforeTable={
        <>
          <EmergencyOpenRecordsBanner companyId={company} focus="advance" />

          {company && (
            <SmoothCollapse in={showOverview}>
              <div className="mb-3">
                <BorrowingDashboardSection
                  moduleConfig={BORROWING_MODULES.SALARY_ADVANCE}
                  company={company}
                  isOpen={true}
                  onClose={() => setShowOverview(false)}
                />
              </div>
            </SmoothCollapse>
          )}

          <SmoothCollapse in={showStats && hasPayPeriod}>
            <div className="mb-3">
              <PayPeriodStatistics
                statistics={statistics?.pay_period}
                loading={statsLoading}
                error={statsError}
                onRetry={fetchStatistics}
                onView={handleViewRepaymentAdvance}
                onClose={() => setShowStats(false)}
                detailBasePath={SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath}
                recordPluralLabel="advances"
              />
            </div>
          </SmoothCollapse>
        </>
      }
      tableProps={{
        searchActions:
          company && can?.disburse ? (
            <AppButton
              variant={selection.active ? 'danger' : 'outline-primary'}
              icon={
                selection.active
                  ? 'solar:close-circle-broken'
                  : 'solar:checklist-minimalistic-broken'
              }
              onClick={selection.toggle}
              {...guideAnchor('salary-advance-management.bulk-disburse')}
            >
              {selection.active ? 'Cancel Selection' : 'Select to Disburse'}
            </AppButton>
          ) : null,
        bulkActionsSection: selection.active ? (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fs-13 text-muted">
              {selection.validIds.length} advance
              {selection.validIds.length === 1 ? '' : 's'} selected
            </span>
            <AppButton
              variant="success"
              icon="solar:card-send-broken"
              onClick={bulkDisburseModal.show}
              disabled={!selection.validIds.length}
            >
              Disburse Selected
            </AppButton>
          </div>
        ) : null,
      }}
    >
      <DisburseModal
        show={bulkDisburseModal.open}
        onHide={bulkDisburseModal.hide}
        rows={bulkRows}
        onDisburseBatch={salaryAdvanceApi.disburseBatch}
        sources={advancePaymentSources}
        companyId={company}
        noun="advance"
        title="Disburse Selected Advances"
        defaultMethod="CASH"
        chooseChequePage
        allowPartial
        recoveryNote="Payroll recovers what has been disbursed so far, from each advance's recovery period on."
        onFinished={() => {
          selection.clear();
          crud.refetch();
        }}
      />
    </CrudListPage>
  );
}
