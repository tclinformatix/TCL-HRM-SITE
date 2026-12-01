'use client';

import React, { useMemo, useCallback, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ModuleGuard,
  SmartTableSection,
  useFeaturePermissions,
  useModal,
  useUrlFilter,
  KpiTile,
  AppButton,
  IconifyIcon,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  formatCurrency,
  guideAnchor,
} from '@/core';
import PageTitle from '@/components/ui/PageTitle';
import FilterContainer from '@/components/ui/FilterContainer';

import { LOAN_REPAYMENTS_CONFIG } from './config/module.config';
import { loanRepaymentApi } from './utils/loanRepaymentApi';
import {
  filterLoanRepayments,
  computeRepaymentStats,
  parsePositiveIntParam,
} from './schemas/loanRepaymentSchema';
import { useLoanRepaymentTableConfig } from './hooks/useLoanRepaymentTableConfig';
import CreateLoanRepaymentModal from './modals/CreateLoanRepaymentModal';
import LoanRepaymentDetailsModal from './modals/LoanRepaymentDetailsModal';

/**
 * Loan Repayments Page (Archetype B — Modal Quick View)
 * Immutable full-balance loan settlements powered by @/core & TanStack Query.
 */
export default function LoanRepaymentsPage() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    LOAN_REPAYMENTS_CONFIG
  );

  // 2. URL-Synced Filters & Pagination State
  const searchText = searchParams.get('search') || '';
  const payPeriodFilter = searchParams.get('pay_period') || '';
  const dateFromFilter = searchParams.get('date_from') || '';
  const dateToFilter = searchParams.get('date_to') || '';
  const pageNo = parsePositiveIntParam(searchParams.get('page'), 1);
  const pageSize = parsePositiveIntParam(
    searchParams.get('page_size'),
    LOAN_REPAYMENTS_CONFIG.defaultPageSize
  );

  // 3. Modals
  const createModal = useModal();
  const viewModal = useModal();
  const [selectedRepayment, setSelectedRepayment] = useState(null);

  // 4. Queries via TanStack Query
  const {
    data: rawRepayments,
    isLoading: repaymentsLoading,
    error: repaymentsError,
  } = useQuery({
    queryKey: [LOAN_REPAYMENTS_CONFIG.queryKey, 'list'],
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

  // 5. Filtering, Pagination & Stats
  const filteredRepayments = useMemo(
    () =>
      filterLoanRepayments(repayments, {
        search: searchText,
        payPeriod: payPeriodFilter,
        dateFrom: dateFromFilter,
        dateTo: dateToFilter,
      }),
    [repayments, searchText, payPeriodFilter, dateFromFilter, dateToFilter]
  );

  const totalRecords = filteredRepayments.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  const safePage = Math.min(pageNo, totalPages);
  const startIndex = (safePage - 1) * pageSize;

  const paginatedRepayments = useMemo(
    () => filteredRepayments.slice(startIndex, startIndex + pageSize),
    [filteredRepayments, startIndex, pageSize]
  );

  const pagination = useMemo(
    () => ({
      currentPage: safePage,
      totalPage: totalPages,
      previousPage: safePage > 1 ? safePage - 1 : null,
      nextPage: safePage < totalPages ? safePage + 1 : null,
      totalRecords,
      count: totalRecords,
      total_pages: totalPages,
      current_page: safePage,
      page_size: pageSize,
    }),
    [safePage, totalPages, totalRecords, pageSize]
  );

  const stats = useMemo(() => computeRepaymentStats(repayments), [repayments]);

  // 6. Handlers
  const handleView = useCallback(
    (repayment) => {
      setSelectedRepayment(repayment);
      viewModal.show();
    },
    [viewModal]
  );

  const handleCreated = useCallback(
    (paidLoanId) => {
      // Optimistically remove the just-closed loan from cached approved-loans so reopening
      // the modal before the background refetch completes cannot offer it again.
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
    },
    [queryClient]
  );

  const appliedFilters = useMemo(() => {
    const items = [];
    if (payPeriodFilter) {
      items.push({
        key: 'pay_period',
        label: 'Pay Period',
        value: payPeriodMap.get(String(payPeriodFilter)) || payPeriodFilter,
      });
    }
    if (dateFromFilter) {
      items.push({ key: 'date_from', label: 'Date From', value: dateFromFilter });
    }
    if (dateToFilter) {
      items.push({ key: 'date_to', label: 'Date To', value: dateToFilter });
    }
    return items;
  }, [payPeriodFilter, dateFromFilter, dateToFilter, payPeriodMap]);

  const handleRemoveFilter = useCallback(
    (key) => patchUrl({ [key]: undefined, page: '1' }),
    [patchUrl]
  );

  const handleClearFilters = useCallback(
    () =>
      patchUrl({
        search: undefined,
        pay_period: undefined,
        date_from: undefined,
        date_to: undefined,
        page: '1',
      }),
    [patchUrl]
  );

  const { columns, actions } = useLoanRepaymentTableConfig({
    payPeriodMap,
    can,
    onView: handleView,
  });

  return (
    <ModuleGuard
      config={LOAN_REPAYMENTS_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={repaymentsError}
    >
      <PageTitle
        title={LOAN_REPAYMENTS_CONFIG.title}
        actions={
          can?.create ? (
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:add-circle-broken"
              {...guideAnchor('loan-repayments.record')}
              onClick={createModal.show}
            >
              Record Full Repayment
            </AppButton>
          ) : null
        }
      />

      {/* Important Policy Notice */}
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

      {/* Summary KPI Tiles */}
      <Row className="g-2 mb-3" {...guideAnchor('loan-repayments.kpis')}>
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

      {/* Pay Period Lookup Error Banner (keeps repayments list usable) */}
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

      {/* Filter Bar */}
      <div {...guideAnchor('loan-repayments.filters')}>
        <FilterContainer
          activeFilterCount={appliedFilters.length}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
          defaultCollapsed={false}
        >
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Pay Period"
                name="pay_period"
                options={payPeriodOptions}
                value={payPeriodFilter}
                onChange={(e) =>
                  patchUrl({ pay_period: e?.target?.value || undefined, page: '1' })
                }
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
                onChange={(e) =>
                  patchUrl({ date_from: e?.target?.value || undefined, page: '1' })
                }
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fs-12 fw-semibold mb-1">Date To</Form.Label>
              <UniversalDatePicker
                type="date"
                placeholder="Date To"
                value={dateToFilter}
                min={dateFromFilter || undefined}
                onChange={(e) =>
                  patchUrl({ date_to: e?.target?.value || undefined, page: '1' })
                }
              />
            </Col>
          </Row>
        </FilterContainer>
      </div>

      {/* Standardized Listing Table */}
      <div {...guideAnchor('loan-repayments.list')}>
        <SmartTableSection
          title="Loan Repayments"
          titleIcon="solar:money-bag-broken"
          data={paginatedRepayments}
          columns={columns}
          actions={actions}
          can={can}
          pagination={pagination}
          tableLoading={repaymentsLoading}
          searchText={searchText}
          onSearchChange={(val) => patchUrl({ search: val || undefined, page: '1' })}
          searchPlaceholder={LOAN_REPAYMENTS_CONFIG.search.placeholder}
          pageSize={pageSize}
          onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          isNavigation={false}
          onRowClick={handleView}
          emptyText={LOAN_REPAYMENTS_CONFIG.emptyText}
        />
      </div>

      {/* Record Full Repayment Modal */}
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

      {/* Repayment Details Quick-View Modal */}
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
    </ModuleGuard>
  );
}
