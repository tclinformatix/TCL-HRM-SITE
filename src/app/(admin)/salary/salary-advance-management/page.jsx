'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';

// Architecture Hooks
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useCrudList from '@/hooks/useCrudList';
import { useModal } from '@/hooks/useModalView';
import { ModuleActionModals } from '@/hooks/useRecordActions';
import useRowSelection from '@/hooks/useRowSelection';
import { makeSelectionColumn } from '@/components/table/SelectionColumn';
import { advancePaymentSources } from '@/utils/paymentSourceApi';

// Module Configuration & API
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from './config/module.config';
import { salaryAdvanceApi } from './utils/salaryAdvanceApi';
import { useSalaryAdvanceTableConfig } from './hooks/useSalaryAdvanceTableConfig';
import { toBulkDisburseRows } from './utils/bulkRows';

// Module Components & Modals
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

  // 1. Unified RBAC Permissions Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    SALARY_ADVANCE_MANAGEMENT_CONFIG
  );

  // 2. Analytics & Overview States
  const [showOverview, setShowOverview] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statistics, setStatistics] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const statsRequestIdRef = useRef(0);
  const fetchStatisticsRef = useRef(null);

  // 3. Standardized Crud List Engine (handles company, URL filters, pagination, TanStack Query, record actions)
  const crud = useCrudList(SALARY_ADVANCE_MANAGEMENT_CONFIG, salaryAdvanceApi, {
    defaultPageSize: 10,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_name ||
      'Salary Advance',
    onDeleteSuccess: () => {
      if (showStats) fetchStatisticsRef.current?.();
    },
  });

  const salaryAdvances = crud.records;
  const company = crud.company;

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
      console.error('Failed to fetch advance statistics:', err);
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

  // 4. Create & Form States
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const createModal = useModal();

  const handleCreate = async (formData) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      const res = await salaryAdvanceApi.create(formData);
      showToast('Salary advance created successfully.', 'success');
      createModal.hide();
      if (res && res.id) {
        router.push(`${SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath}/${res.id}?company_id=${company}`);
      } else {
        crud.refetch();
        if (showStats) fetchStatistics();
      }
    } catch (err) {
      showToast(err.message || 'Failed to create salary advance.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') {
          setFormErrors(parsed);
        }
      } catch (e) {
        /* non-json error */
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewRepaymentAdvance = useCallback(
    (record) => {
      if (record && record.advance_id) {
        router.push(`${SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath}/${record.advance_id}?company_id=${company}`);
      }
    },
    [router, company]
  );

  // 5. Table Configuration Hook
  const { columns, actions } = useSalaryAdvanceTableConfig();

  // 6. Bulk Disburse Row Selection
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

  return (
    <ModuleGuard
      config={SALARY_ADVANCE_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={SALARY_ADVANCE_MANAGEMENT_CONFIG.title} />

      {/* Emergency records waiting for an advance to be raised or disbursed. */}
      <EmergencyOpenRecordsBanner companyId={company} focus="advance" />

      <Row>
        <Col xl={12}>
          {/* Universal Declarative CRUD Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            utilsApi={fetchFilterUtils}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            canExport={can.export}
            onExportClick={() =>
              router.push(
                `/salary/salary-advance-reports${company ? `?company=${company}` : ''}`
              )
            }
            preActions={
              <>
                <AnalyticsButton
                  show={showOverview}
                  onClick={() => setShowOverview((prev) => !prev)}
                  label="Advance Overview"
                  icon="solar:chart-square-bold"
                />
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
          />

          {/* Borrowing Analytics Overview Panel */}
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

          {/* Pay Period Statistics Panel */}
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

          {/* Flicker-free TanStack Query Smart Table Section */}
          <SmartTableSection
            title="Salary Advances"
            titleIcon={SALARY_ADVANCE_MANAGEMENT_CONFIG.icon}
            columns={selectionColumns}
            actions={actions}
            can={can}
            onRowClick={crud.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary advances found."
            {...crud.tableProps}
            searchActions={
              company && can.disburse ? (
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
              ) : null
            }
            bulkActionsSection={
              selection.active ? (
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
              ) : null
            }
          />
        </Col>
      </Row>

      {/* Bulk Disburse Modal */}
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
        allowPartial
        recoveryNote="Payroll recovers what has been disbursed so far, from each advance's recovery period on."
        onFinished={() => {
          selection.clear();
          crud.refetch();
        }}
      />

      {/* Standardized Create Salary Advance Modal */}
      <CreateSalaryAdvanceModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreate}
        companies={crud.companies}
        preselectedCompany={company}
        submitting={submitting}
        formErrors={formErrors}
      />

      {/* Global Record History & Model History Modals */}
      <ModuleActionModals recordActions={crud.recordActions} />
    </ModuleGuard>
  );
}
