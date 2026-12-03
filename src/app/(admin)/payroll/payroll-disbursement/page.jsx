'use client';

import React, { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudFilterPanel,
  CrudHeaderActions,
  IconifyIcon,
  KpiTile,
  ModuleGuard,
  PageTitle,
  SmartTableSection,
  defineColumn,
  formatDateText,
  useCrudList,
  useModal,
} from '@/core';
import EmergencyOpenRecordsBanner from '@/components/payroll/EmergencyOpenRecordsBanner';
import DisbursementProgress from '@/components/payroll/DisbursementProgress';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { formatCurrency } from '@/utils/numberFormatter';
import { PAYROLL_DISBURSEMENT_CONFIG } from './config/module.config';
import HoldRegisterModal from './modals/HoldRegisterModal';
import { payrollDisbursementApi } from './utils/payrollDisbursementApi';

/**
 * Payroll Disbursement — the queue.
 *
 * Lists only approved runs that still have salaries left to pay, paired with a
 * live KPI strip and the company-wide Salary Hold Register.
 */
export default function PayrollDisbursementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { loading: permissionsLoading, can } = usePayrollDisbursementPermissions();

  const crud = useCrudList(PAYROLL_DISBURSEMENT_CONFIG, payrollDisbursementApi, {
    can,
  });

  const { company, filterValues } = crud;

  const { data: summary = null, refetch: refetchSummary } = useQuery({
    queryKey: ['payroll-disbursement', 'summary', company, filterValues],
    queryFn: () =>
      payrollDisbursementApi
        .summary({ company_id: company, ...filterValues })
        .catch(() => null),
    enabled: Boolean(company && can.view && !permissionsLoading),
    staleTime: 30 * 1000,
  });

  const holdsModal = useModal();

  const openRun = useCallback(
    (row) => {
      if (!row?.id) return;
      router.push(`/payroll/payroll-disbursement/${row.id}?company_id=${company}`);
    },
    [router, company]
  );

  const columns = useMemo(
    () => [
      defineColumn({
        key: 'run_name',
        label: 'Payroll Run',
        underlineOnHover: true,
        render: (value, row) => (
          <div style={{ maxWidth: 300, whiteSpace: 'normal' }}>
            <div className="fw-semibold text-body">{value}</div>
            <small className="text-muted">
              {row.pay_period_name}
              {row.approved_at && ` · approved ${formatDateText(row.approved_at)}`}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'locations',
        label: 'Locations',
        render: (value) => {
          const names = (value || []).map((l) => l.name);
          return (
            <span
              className="text-muted fs-13 d-inline-block text-truncate"
              style={{ maxWidth: 260 }}
              title={names.join(', ')}
            >
              {names.length > 2
                ? `${names.slice(0, 2).join(', ')} +${names.length - 2}`
                : names.join(', ') || '—'}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'record_count',
        label: 'People',
        align: 'center',
        render: (value, row) => (
          <div className="text-center">
            <div className="fw-semibold">{value}</div>
            <small className="text-muted">{row.paid_count} paid</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'paid_total',
        label: 'Progress',
        render: (value, row) => (
          <DisbursementProgress
            compact
            netTotal={row.net_total}
            paidTotal={value}
            heldAmount={row.held_amount}
            partialCount={row.partial_count}
            heldCount={row.held_count}
          />
        ),
      }),
      defineColumn({
        key: 'outstanding_total',
        label: 'Still to Pay',
        align: 'right',
        render: (value, row) => (
          <div className="text-end">
            <div className="fw-bold font-monospace text-primary">{formatCurrency(value)}</div>
            <small className="text-muted font-monospace">of {formatCurrency(row.net_total)}</small>
          </div>
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [{ key: 'view', label: 'Open', icon: 'solar:card-send-broken', onClick: openRun }],
    [openRun]
  );

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['payroll-disbursement'] });
    await Promise.all([crud.refetch(), refetchSummary()]);
  }, [queryClient, crud, refetchSummary]);

  const heldCount = summary?.held_count || 0;

  return (
    <ModuleGuard
      config={PAYROLL_DISBURSEMENT_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title="Payroll Disbursement" subName="Payroll" />
      <EmergencyOpenRecordsBanner companyId={company} focus="payroll" />

      <Row className="g-3 mb-3">
        <Col xs={6} md={4} xl>
          <KpiTile
            label="Ready to Pay"
            value={formatCurrency(summary?.ready_total || 0)}
            icon="solar:card-send-broken"
            variant="primary"
            sub={`${summary?.ready_count ?? 0} salaries across ${summary?.run_count ?? 0} run(s)`}
          />
        </Col>
        <Col xs={6} md={4} xl>
          <KpiTile
            label="Part-paid"
            value={summary?.partial_count ?? 0}
            icon="solar:wallet-money-broken"
            variant="warning"
            sub="Salaries paid in part, rest still owed"
          />
        </Col>
        <Col xs={6} md={4} xl>
          <KpiTile
            label="On Hold"
            value={formatCurrency(summary?.held_amount || 0)}
            icon="solar:hand-stars-broken"
            variant="danger"
            sub={`${summary?.held_count ?? 0} salary hold(s)`}
            onClick={company ? holdsModal.show : undefined}
            title="Open the hold register"
          />
        </Col>
        <Col xs={6} md={6} xl>
          <KpiTile
            label="Paid So Far"
            value={formatCurrency(summary?.paid_total || 0)}
            icon="solar:check-circle-broken"
            variant="success"
            sub={`of ${formatCurrency(summary?.net_total || 0)} net payroll`}
          />
        </Col>
        <Col xs={12} md={6} xl>
          <KpiTile
            label="Awaiting Posting"
            value={summary?.awaiting_posting_count ?? 0}
            icon="solar:document-text-broken"
            variant="info"
            sub={`${formatCurrency(summary?.awaiting_posting_amount || 0)} in vouchers finance has not posted`}
          />
        </Col>
      </Row>

      <CrudFilterPanel
        {...crud.filterProps}
        guideId="payroll.disbursement.filters"
        defaultCollapsed={false}
      />

      <Row className="g-0 mb-2">
        <Col xs={12}>
          <CrudHeaderActions
            config={PAYROLL_DISBURSEMENT_CONFIG}
            guideId="payroll.disbursement.filters"
            hasFilters={crud.totalFilterCount > 0}
            activeFilterCount={crud.activeFilterCount}
            onResetFilters={crud.handleResetFilters}
            canCreate={false}
            canAuditViewModel={false}
            canExport={false}
            extraActions={
              <AppButton
                variant={heldCount > 0 ? 'outline-danger' : 'outline-primary'}
                size="sm"
                icon="solar:hand-stars-broken"
                onClick={holdsModal.show}
                disabled={!company}
              >
                Salary Holds
                {heldCount > 0 && <span className="badge bg-danger ms-1">{heldCount}</span>}
              </AppButton>
            }
          />
        </Col>
      </Row>

      <SmartTableSection
        columns={columns}
        actions={actions}
        can={{ ...can, view: true }}
        onRowClick={openRun}
        title="Awaiting Disbursement"
        titleIcon="solar:card-send-broken"
        emptyText="Nothing to pay — every approved run is paid in full."
        guideId="payroll.disbursement.list"
        {...crud.tableProps}
      />

      <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
        <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
        A run appears here once it is approved, and leaves once every salary in it is paid in
        full. A held salary keeps its run here until the hold is released and it is paid.
      </div>

      <HoldRegisterModal
        show={holdsModal.open}
        onHide={holdsModal.hide}
        companyId={company}
        canRelease={can.releaseHold}
        onChanged={refresh}
      />
    </ModuleGuard>
  );
}
