'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import SmoothCollapse from '@/components/ui/SmoothCollapse';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';

// Architecture Hooks
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useCrudList from '@/hooks/useCrudList';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useRowSelection from '@/hooks/useRowSelection';
import { makeSelectionColumn } from '@/components/table/SelectionColumn';
import { loanPaymentSources } from '@/utils/paymentSourceApi';

// Module Configuration & API
import { LOAN_MANAGEMENT_CONFIG } from './config/module.config';
import { loanApi } from './utils/loanApi';
import { useLoanTableConfig } from './hooks/useLoanTableConfig';

// Module Components & Modals
import BorrowingDashboardSection, { BORROWING_MODULES } from '@/components/borrowing/BorrowingDashboardSection';
import PayPeriodStatistics from './components/PayPeriodStatistics';
import CreateLoanModal from './modals/CreateLoanModal';
import BulkDisburseModal from '@/components/accounting/BulkDisburseModal';

export default function LoanManagementPage() {
  const router = useRouter();

  // 1. Unified RBAC Permissions Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(LOAN_MANAGEMENT_CONFIG);

  // 2. Standardized Crud List Engine
  const crud = useCrudList(LOAN_MANAGEMENT_CONFIG, loanApi, {
    defaultPageSize: 10,
    extraFilterKeys: ['start_date', 'end_date'],
  });

  const loans = crud.records;
  const company = crud.company;

  // 3. Analytics & Overview States
  const [showOverview, setShowOverview] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statistics, setStatistics] = useState(null);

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

  // 4. Record Actions & Delete Handlers
  const recordActions = useRecordActions({
    modelName: LOAN_MANAGEMENT_CONFIG.modelName,
    basePath: LOAN_MANAGEMENT_CONFIG.basePath,
    selectedCompany: company,
    deleteApiFn: loanApi.delete,
    historyApiFn: loanApi.getHistory,
    modelHistoryApiFn: loanApi.getHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (${row.employee_details.employee_id})`
        : `#${row.id}`,
    onDeleteSuccess: () => {
      crud.refetch();
      if (showStats) fetchStatistics();
    },
  });

  // 5. Table Configuration Hook
  const { columns, actions } = useLoanTableConfig({
    onView: (row) =>
      router.push(`${LOAN_MANAGEMENT_CONFIG.basePath}/${row.id}?company_id=${company}`),
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  });

  // 6. Bulk Disburse Row Selection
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

  // 7. Create Loan Modal & Submitting State
  const createModal = useModal();
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const handleCreate = async (payload) => {
    setSubmitting(true);
    setFormErrors({});
    try {
      const res = await loanApi.create(payload);
      showToast('Loan request created successfully.', 'success');
      createModal.hide();
      if (res?.id) {
        router.push(`${LOAN_MANAGEMENT_CONFIG.basePath}/${res.id}?company_id=${company}`);
      } else {
        crud.refetch();
        if (showStats) fetchStatistics();
      }
    } catch (err) {
      showToast(err.message || 'Failed to create loan request.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') {
          setFormErrors(parsed);
        }
      } catch (e) {}
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <ModuleGuard
      config={LOAN_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={LOAN_MANAGEMENT_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Universal Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can?.create}
            canAuditViewModel={can?.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
            extraFilters={
              <>
                <Col xs={12} xl={2} lg={3} md={6}>
                  <UniversalDatePicker
                    label="Start Date"
                    value={crud.filterValues?.start_date || ''}
                    onChange={(e) => crud.handleFilterChange('start_date', e.target.value)}
                    max={crud.filterValues?.end_date || today}
                    disabled={!company}
                  />
                </Col>
                <Col xs={12} xl={2} lg={3} md={6}>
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
            preActions={
              <>
                <AnalyticsButton
                  show={showOverview}
                  onClick={() => setShowOverview((prev) => !prev)}
                  label="Loan Overview"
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
            extraActions={
              can?.export && (
                <AppButton
                  variant="outline-secondary"
                  size="sm"
                  icon="solar:export-bold"
                  onClick={() =>
                    router.push(
                      `/loan/loan-reports${company ? `?company=${company}` : ''}`
                    )
                  }
                >
                  Export Reports
                </AppButton>
              )
            }
          />

          {/* Expandable Overview Section */}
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

          {/* Expandable Pay Period Statistics Section */}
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

          {/* Unified Smart Table Section */}
          <SmartTableSection
            {...crud.tableProps}
            columns={selectionColumns}
            actions={actions}
            can={can}
            onRowClick={(row) =>
              router.push(`${LOAN_MANAGEMENT_CONFIG.basePath}/${row.id}?company_id=${company}`)
            }
            title="Loan Requests"
            titleIcon="solar:hand-stars-broken"
            className="mt-3"
            searchActions={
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
              ) : null
            }
            bulkActionsSection={
              selection.active ? (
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
              ) : null
            }
          />
        </Col>
      </Row>

      {/* Modals Orchestration */}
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

      <CreateLoanModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreate}
        companies={crud.companies}
        preselectedCompany={company}
        submitting={submitting}
        formErrors={formErrors}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
