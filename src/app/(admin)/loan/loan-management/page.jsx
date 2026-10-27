'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Col } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import {
  CrudListPage,
  useCrudList,
  useModal,
  useRowSelection,
  makeSelectionColumn,
  UniversalDatePicker,
  AnalyticsButton,
  SmoothCollapse,
  AppButton,
} from '@/core';

// Module Configuration & API
import { LOAN_MANAGEMENT_CONFIG } from './config/module.config';
import { loanApi } from './utils/loanApi';
import { useLoanTableConfig } from './hooks/useLoanTableConfig';

// Module Components & Modals
import BorrowingDashboardSection, { BORROWING_MODULES } from '@/components/borrowing/BorrowingDashboardSection';
import PayPeriodStatistics from './components/PayPeriodStatistics';
import CreateLoanModal from './modals/CreateLoanModal';
import BulkDisburseModal from '@/components/accounting/BulkDisburseModal';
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
    extraFilterKeys: ['start_date', 'end_date'],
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

  const fetchStatistics = useCallback(async () => {
    if (!company) return;
    setStatsLoading(true);
    try {
      const data = await loanApi.getCompanyStatistics({
        companyId: company,
        start_date: crud.filterValues?.start_date || undefined,
        end_date: crud.filterValues?.end_date || undefined,
        pay_period_id: crud.filterValues?.pay_period_id || undefined,
      });
      setStatistics(data);
    } catch (err) {
      console.error('Failed to fetch loan statistics:', err);
    } finally {
      setStatsLoading(false);
    }
  }, [company, crud.filterValues?.start_date, crud.filterValues?.end_date, crud.filterValues?.pay_period_id]);

  useEffect(() => {
    if (showStats && hasPayPeriod) {
      fetchStatistics();
    }
  }, [showStats, hasPayPeriod, fetchStatistics]);

  // 3. Table Configuration Hook
  const { columns, actions } = useLoanTableConfig();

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

  const today = new Date().toISOString().split('T')[0];

  return (
    <CrudListPage
      config={LOAN_MANAGEMENT_CONFIG}
      crud={crud}
      columns={selectionColumns}
      actions={actions}
      tableTitle="Loan Requests"
      titleIcon="solar:hand-stars-broken"
      CreateModal={CreateLoanModal}
      extraFilters={
        <>
          <Col xs={12} xl={3} lg={3} md={6}>
            <UniversalDatePicker
              label="Start Date"
              value={crud.filterValues?.start_date || ''}
              onChange={(e) => crud.handleFilterChange('start_date', e.target.value)}
              max={crud.filterValues?.end_date || today}
              disabled={!company}
            />
          </Col>
          <Col xs={12} xl={3} lg={3} md={6}>
            <UniversalDatePicker
              label="End Date"
              value={crud.filterValues?.end_date || ''}
              onChange={(e) => crud.handleFilterChange('end_date', e.target.value)}
              min={crud.filterValues?.start_date || ''}
              max={today}
              disabled={!company}
            />
          </Col>
        </>
      }
      canExport={false}
      preActions={
        <>
          <AnalyticsButton
            show={showOverview}
            onClick={() => setShowOverview((prev) => !prev)}
            label="Loan Overview"
            icon="solar:chart-square-bold"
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
      <BulkDisburseModal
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
