'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  CrudListPage,
  useCrudList,
  useModal,
  useRowSelection,
  makeSelectionColumn,
  AnalyticsButton,
  SmoothCollapse,
  AppButton,
  showToast,
  guideAnchor,
} from '@/core';

// Module Configuration & API
import { LOAN_MANAGEMENT_CONFIG } from './config/module.config';
import { loanApi } from './utils/loanApi';
import { useLoanTableConfig } from './hooks/useLoanTableConfig';

// Module Components & Modals
import BorrowingDashboardSection, { BORROWING_MODULES } from '@/components/borrowing/BorrowingDashboardSection';
import PayPeriodStatistics from '@/components/borrowing/PayPeriodStatistics';
import CreateLoanModal from './modals/CreateLoanModal';
import DisburseModal from '@/components/accounting/DisburseModal';
import { loanPaymentSources } from '@/utils/paymentSourceApi';

export default function LoanManagementPage() {
  const router = useRouter();

  // 1. Overview & Statistics States
  const [showOverview, setShowOverview] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statistics, setStatistics] = useState(null);

  // 2. Standardized Crud List Engine
  const crud = useCrudList(LOAN_MANAGEMENT_CONFIG, loanApi, {
    defaultPageSize: 10,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || 'Loan Request',
    onDeleteSuccess: () => {
      if (showStats) fetchStatistics();
    },
  });

  const loans = crud.records;
  const company = crud.company;
  const can = crud.can;
  const hasPayPeriod = Boolean(crud.filterValues?.pay_period_id);

  const statsRequestIdRef = useRef(0);

  const fetchStatistics = useCallback(async () => {
    if (!company) return;
    const requestId = ++statsRequestIdRef.current;
    setStatsLoading(true);
    try {
      const data = await loanApi.getCompanyStatistics({
        companyId: company,
        start_date: crud.filterValues?.start_date || undefined,
        end_date: crud.filterValues?.end_date || undefined,
        pay_period_id: crud.filterValues?.pay_period_id || undefined,
      });
      if (requestId === statsRequestIdRef.current) {
        setStatistics(data);
      }
    } catch (err) {
      if (requestId === statsRequestIdRef.current) {
        showToast(err?.message || 'Failed to load pay period loan statistics.', 'danger');
      }
    } finally {
      if (requestId === statsRequestIdRef.current) {
        setStatsLoading(false);
      }
    }
  }, [company, crud.filterValues?.start_date, crud.filterValues?.end_date, crud.filterValues?.pay_period_id]);

  useEffect(() => {
    if (showStats && hasPayPeriod) {
      fetchStatistics();
    } else {
      statsRequestIdRef.current += 1;
      setStatsLoading(false);
    }
    return () => {
      statsRequestIdRef.current += 1;
    };
  }, [showStats, hasPayPeriod, fetchStatistics]);

  // 3. Table Configuration Hook
  const { columns } = useLoanTableConfig();

  // 4. Bulk Disburse Row Selection
  const isDisbursable = useCallback((row) => {
    const status = String(row?.status || '').toUpperCase();
    return status === 'APPROVED' || status === 'DISBURSED' || status === 'ACTIVE';
  }, []);

  const selection = useRowSelection(loans, isDisbursable);
  const bulkDisburseModal = useModal();

  const selectionColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, {
          ineligibleTitle:
            'Only an approved loan with money still to pay out can be disbursed.',
        }),
        ...columns,
      ]),
    [columns, selection]
  );

  const bulkRows = useMemo(
    () =>
      selection.validRows.map((row) => ({
        id: row.id,
        employeeName: row.employee_details?.employee_full_name || '—',
        employeeId: row.employee_details?.employee_id || '',
        outstanding: row.loan_amount,
      })),
    [selection.validRows]
  );

  return (
    <CrudListPage
      crud={crud}
      columns={selectionColumns}
      tableTitle="Loan Requests"
      titleIcon="solar:hand-stars-broken"
      CreateModal={CreateLoanModal}
      canExport={false}
      preActions={
        <>
          <AnalyticsButton
            show={showOverview}
            onClick={() => setShowOverview((prev) => !prev)}
            label="Loan Overview"
            icon="solar:chart-square-bold"
            {...guideAnchor('loan-management.overview')}
          />
          <AppButton
            pill
            variant="outline-secondary"
            size="sm"
            icon="solar:document-text-broken"
            onClick={() =>
              router.push(`/loan/loan-reports${company ? `?company=${company}` : ''}`)
            }
            className="shadow-sm transition-all"
            style={{ height: '34px', fontSize: '12px', fontWeight: '600' }}
          >
            Reports Hub
          </AppButton>
          {hasPayPeriod && (
            <AnalyticsButton
              show={showStats}
              onClick={() => setShowStats((prev) => !prev)}
              label="Pay Period Detail"
              icon="solar:calculator-bold-duotone"
              {...guideAnchor('loan-management.pay-period-stats')}
            />
          )}
        </>
      }
      beforeTable={
        <>
          {company && (
            <SmoothCollapse in={showOverview}>
              <div className="mb-3">
                <BorrowingDashboardSection
                  moduleConfig={BORROWING_MODULES.LOAN}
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
                detailBasePath={LOAN_MANAGEMENT_CONFIG.basePath}
                recordPluralLabel="records"
                onView={(record) => {
                  const id = record?.loan_id || record?.id;
                  if (id) {
                    router.push(
                      `${LOAN_MANAGEMENT_CONFIG.basePath}/${id}?company_id=${company}`
                    );
                  }
                }}
                onClose={() => setShowStats(false)}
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
            >
              {selection.active ? 'Cancel Selection' : 'Select to Disburse'}
            </AppButton>
          ) : null,
        bulkActionsSection: selection.active ? (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fs-13 text-muted">
              {selection.validIds.length} loan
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
        defaultMethod="CASH"
        chooseChequePage
        show={bulkDisburseModal.open}
        onHide={bulkDisburseModal.hide}
        rows={bulkRows}
        onDisburseBatch={loanApi.disburseBatch}
        sources={loanPaymentSources}
        companyId={company}
        noun="loan"
        title="Disburse Selected Loans"
        onFinished={() => {
          selection.clear();
          crud.refetch();
        }}
      />
    </CrudListPage>
  );
}
