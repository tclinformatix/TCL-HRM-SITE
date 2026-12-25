'use client';

import React, { useMemo, useCallback, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudListPage,
  IconifyIcon,
  KpiTile,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  formatCurrency,
  guideAnchor,
  useCrudList,
  useModal,
} from '@/core';

import { LOAN_REPAYMENTS_CONFIG } from './config/module.config';
import { loanRepaymentApi } from './utils/loanRepaymentApi';
import {
  filterLoanRepayments,
  computeRepaymentStats,
} from './schemas/loanRepaymentSchema';
import { useLoanRepaymentTableConfig } from './hooks/useLoanRepaymentTableConfig';
import CreateLoanRepaymentModal from './modals/CreateLoanRepaymentModal';
import LoanRepaymentDetailsModal from './modals/LoanRepaymentDetailsModal';

/**
 * Loan Repayments Page (Arch B — Modal Quick View via CrudListPage).
 * Immutable full-balance loan settlements powered by @/core & TanStack Query.
 */
export default function LoanRepaymentsPage() {
  const queryClient = useQueryClient();

  const createModal = useModal();
  const viewModal = useModal();
  const [selectedRepayment, setSelectedRepayment] = useState(null);

  const repaymentListApi = useMemo(
    () => ({
      get: async ({
        page = 1,
        page_size = LOAN_REPAYMENTS_CONFIG.defaultPageSize,
        search = '',
        pay_period = '',
        date_from = '',
        date_to = '',
      } = {}) => {
        const raw = await queryClient.ensureQueryData({
          queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'all'],
          queryFn: () => loanRepaymentApi.get(),
          staleTime: 30 * 1000,
        });
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
            ? raw.results
            : [];
        const filtered = filterLoanRepayments(list, {
          search,
          payPeriod: pay_period,
          dateFrom: date_from,
          dateTo: date_to,
        });
        const totalRecords = filtered.length;
        const totalPage = Math.max(1, Math.ceil(totalRecords / page_size));
        const safePage = Math.min(page, totalPage);
        const start = (safePage - 1) * page_size;
        return {
          results: filtered.slice(start, start + page_size),
          count: totalRecords,
          total_pages: totalPage,
          current_page: safePage,
        };
      },
    }),
    [queryClient]
  );

  const crud = useCrudList(LOAN_REPAYMENTS_CONFIG, repaymentListApi, {
    extraFilterKeys: ['pay_period', 'date_from', 'date_to'],
  });
  const { can, filterValues } = crud;

  const payPeriodFilter = filterValues?.pay_period || '';
  const dateFromFilter = filterValues?.date_from || '';
  const dateToFilter = filterValues?.date_to || '';

  const { data: rawRepayments } = useQuery({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'all'],
    queryFn: () => loanRepaymentApi.get(),
    enabled: Boolean(can?.view),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  const {
    data: rawLoans,
    isLoading: loansLoading,
    error: loansError,
    refetch: refetchLoans,
  } = useQuery({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'approved-loans'],
    queryFn: () => loanRepaymentApi.getApprovedLoans(),
    enabled: Boolean(can?.view && can?.create),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const {
    data: rawPayPeriods,
    isLoading: payPeriodsLoading,
    error: payPeriodsError,
    refetch: refetchPayPeriods,
  } = useQuery({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'pay-periods'],
    queryFn: () => loanRepaymentApi.getPayPeriods(),
    enabled: Boolean(can?.view),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const repayments = useMemo(
    () =>
      Array.isArray(rawRepayments)
        ? rawRepayments
        : Array.isArray(rawRepayments?.results)
          ? rawRepayments.results
          : [],
    [rawRepayments]
  );

  const loansWithBalance = useMemo(() => {
    const list = Array.isArray(rawLoans)
      ? rawLoans
      : Array.isArray(rawLoans?.results)
        ? rawLoans.results
        : [];
    return list.filter((loan) => Number(loan?.remaining_balance) > 0);
  }, [rawLoans]);

  const payPeriods = useMemo(
    () =>
      Array.isArray(rawPayPeriods)
        ? rawPayPeriods
        : Array.isArray(rawPayPeriods?.results)
          ? rawPayPeriods.results
          : [],
    [rawPayPeriods]
  );

  const payPeriodMap = useMemo(() => {
    const map = new Map();
    payPeriods.forEach((p) => {
      if (p?.id != null) {
        map.set(String(p.id), p.period_name || `${p.start_date} to ${p.end_date}`);
      }
    });
    return map;
  }, [payPeriods]);

  const payPeriodOptions = useMemo(
    () =>
      payPeriods.map((p) => ({
        value: String(p.id),
        label: p.period_name || `${p.start_date} to ${p.end_date}`,
      })),
    [payPeriods]
  );

  const stats = useMemo(() => computeRepaymentStats(repayments), [repayments]);

  const handleView = useCallback(
    (repayment) => {
      setSelectedRepayment(repayment);
      viewModal.show();
    },
    [viewModal]
  );

  const handleCreated = useCallback(
    (paidLoanId) => {
      if (paidLoanId !== undefined && paidLoanId !== null && paidLoanId !== '') {
        queryClient.setQueryData(
          [LOAN_REPAYMENTS_CONFIG.queryKey, 'approved-loans'],
          (previous) => {
            if (Array.isArray(previous)) {
              return previous.filter((l) => String(l?.id) !== String(paidLoanId));
            }
            if (previous && Array.isArray(previous.results)) {
              return {
                ...previous,
                results: previous.results.filter(
                  (l) => String(l?.id) !== String(paidLoanId)
                ),
              };
            }
            return previous;
          }
        );
      }
      queryClient.invalidateQueries({ queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey] });
      crud.refetch();
    },
    [queryClient, crud]
  );

  const { columns, actions } = useLoanRepaymentTableConfig({
    payPeriodMap,
    can,
    onView: handleView,
  });

  const statsStrip = (
    <Row className="g-2 mb-2" {...guideAnchor('loan-repayments.kpis')}>
      <Col xs={6} md={4}>
        <KpiTile
          label="Total Repayments"
          value={stats.totalCount}
          icon="solar:dollar-minimalistic-broken"
          variant="primary"
        />
      </Col>
      <Col xs={6} md={4}>
        <KpiTile
          label="Total Amount Paid"
          value={formatCurrency(stats.totalAmountPaid)}
          icon="solar:banknote-2-broken"
          variant="success"
        />
      </Col>
      <Col xs={12} md={4}>
        <KpiTile
          label="Total Loan"
          value={formatCurrency(stats.totalPrincipal)}
          icon="solar:wallet-money-broken"
          variant="warning"
        />
      </Col>
    </Row>
  );

  const extraFilters = (
    <>
      <Col md={4}>
        <UniversalSearchableDropdown
          label="Pay Period"
          name="pay_period"
          options={payPeriodOptions}
          value={payPeriodFilter}
          onChange={(e) => crud.handleFilterChange('pay_period', e?.target?.value || '')}
          placeholder="All Pay Periods"
          isClearable
        />
      </Col>
      <Col md={4}>
        <Form.Label className="fs-12 fw-semibold mb-1">Date From</Form.Label>
        <UniversalDatePicker
          type="date"
          placeholder="Date From"
          value={dateFromFilter}
          max={dateToFilter || undefined}
          onChange={(e) => crud.handleFilterChange('date_from', e?.target?.value || '')}
        />
      </Col>
      <Col md={4}>
        <Form.Label className="fs-12 fw-semibold mb-1">Date To</Form.Label>
        <UniversalDatePicker
          type="date"
          placeholder="Date To"
          value={dateToFilter}
          min={dateFromFilter || undefined}
          onChange={(e) => crud.handleFilterChange('date_to', e?.target?.value || '')}
        />
      </Col>
    </>
  );

  const beforeTable = (
    <>
      <Alert variant="info" className="d-flex align-items-start mb-3 fs-13">
        <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-18 flex-shrink-0" />
        <div>
          <h6 className="mb-1 fs-13 fw-bold">Important Notice about Loan Repayments</h6>
          <ul className="mb-0 ps-3">
            <li>
              Each repayment must be for the <strong>full remaining balance</strong> of the loan
            </li>
            <li>Partial payments are not allowed — loans must be paid in full</li>
            <li>
              Once a repayment is recorded, it <strong>cannot be edited or deleted</strong>
            </li>
            <li>Recording a repayment will immediately close the loan</li>
          </ul>
        </div>
      </Alert>

      {payPeriodsError && (
        <Alert
          variant="warning"
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 fs-13"
        >
          <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
            <span>
              {payPeriodsError?.message ||
                'Failed to load pay periods. Pay period names and filters may be unavailable.'}
            </span>
          </div>
          <AppButton
            variant="outline-warning"
            size="sm"
            icon="solar:restart-broken"
            onClick={() => refetchPayPeriods()}
          >
            Retry
          </AppButton>
        </Alert>
      )}
    </>
  );

  return (
    <CrudListPage
      config={LOAN_REPAYMENTS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      tableTitle="Loan Repayments"
      titleIcon="solar:money-bag-broken"
      emptyText={LOAN_REPAYMENTS_CONFIG.emptyText}
      isNavigation={false}
      onView={handleView}
      onRowClick={handleView}
      onCreateClick={can?.create ? createModal.show : undefined}
      canCreate={Boolean(can?.create)}
      canExport={false}
      statsStrip={statsStrip}
      extraFilters={extraFilters}
      beforeTable={beforeTable}
      viewportLocked={false}
    >
      {can?.create && (
        <CreateLoanRepaymentModal
          show={createModal.open}
          onHide={createModal.hide}
          loans={loansWithBalance}
          loansLoading={loansLoading}
          loansError={loansError}
          onRetryLoans={refetchLoans}
          payPeriods={payPeriods}
          payPeriodsLoading={payPeriodsLoading}
          payPeriodsError={payPeriodsError}
          onRetryPayPeriods={refetchPayPeriods}
          onSuccess={handleCreated}
          guideId="loan-repayments.record-modal"
        />
      )}

      <LoanRepaymentDetailsModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setSelectedRepayment(null);
        }}
        repayment={selectedRepayment}
        payPeriodName={
          selectedRepayment?.pay_period_name ||
          (selectedRepayment?.pay_period != null
            ? payPeriodMap.get(String(selectedRepayment.pay_period)) || '—'
            : '—')
        }
        guideId="loan-repayments.details-modal"
      />
    </CrudListPage>
  );
}
