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
import { advancePaymentSources } from '@/utils/paymentSourceApi';

// Module Configuration & API
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from './config/module.config';
import { salaryAdvanceApi } from './utils/salaryAdvanceApi';
import { useSalaryAdvanceTableConfig } from './hooks/useSalaryAdvanceTableConfig';

// Module Components & Modals
import BorrowingDashboardSection, { BORROWING_MODULES } from '@/components/borrowing/BorrowingDashboardSection';
import PayPeriodStatistics from './components/PayPeriodStatistics';
import CreateSalaryAdvanceModal from './modals/CreateSalaryAdvanceModal';
import BulkDisburseModal from '@/components/accounting/BulkDisburseModal';

export default function SalaryAdvanceManagementPage() {
  const router = useRouter();

  // 1. Unified RBAC Permissions Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    SALARY_ADVANCE_MANAGEMENT_CONFIG
  );

  // 2. Standardized Crud List Engine
  const crud = useCrudList(SALARY_ADVANCE_MANAGEMENT_CONFIG, salaryAdvanceApi, {
    defaultPageSize: 10,
    extraFilterKeys: ['start_date', 'end_date'],
  });

  const salaryAdvances = crud.records;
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
      const data = await salaryAdvanceApi.getCompanyStatistics({
        companyId: company,
        start_date: crud.filterValues?.start_date || undefined,
        end_date: crud.filterValues?.end_date || undefined,
        pay_period_id: crud.filterValues?.pay_period_id || undefined,
      });
      setStatistics(data);
    } catch (err) {
      console.error('Failed to fetch advance statistics:', err);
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
    modelName: SALARY_ADVANCE_MANAGEMENT_CONFIG.modelName,
    basePath: SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath,
    selectedCompany: company,
    deleteApiFn: salaryAdvanceApi.delete,
    historyApiFn: salaryAdvanceApi.getHistory,
    modelHistoryApiFn: salaryAdvanceApi.getHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_name
        ? `${row?.employee_details?.employee_full_name || row?.employee_name} (${row?.employee_details?.employee_id || row?.employee_id || row?.id})`
        : `#${row.id}`,
    onDeleteSuccess: () => {
      crud.refetch();
      if (showStats) fetchStatistics();
    },
  });

  // 5. Create & Form States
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

  // 6. Table Configuration Hook
  const { columns, actions } = useSalaryAdvanceTableConfig({
    onView: recordActions.handleView,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    can,
  });

  // 7. Bulk Disburse Row Selection
  const isDisbursable = useCallback(
    (row) => String(row?.status || '').toUpperCase() === 'APPROVED',
    []
  );
  const selection = useRowSelection(salaryAdvances, isDisbursable);
  const bulkDisburseModal = useModal();

  const selectionColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, {
          ineligibleTitle: 'Only an approved advance can be disbursed.',
        }),
        ...columns,
      ]),
    [columns, selection]
  );

  const bulkRows = useMemo(
    () =>
      selection.validRows.map((row) => ({
        id: row.id,
        employeeName: row.employee_details?.employee_full_name || row.employee_name || '—',
        employeeId: row.employee_details?.employee_id || row.employee_id || '',
        outstanding: row.advance_amount,
      })),
    [selection.validRows]
  );

  // Extra filter controls: Date Range Pickers
  const extraFilters = useMemo(
    () => (
      <div className="d-flex align-items-center gap-2">
        <UniversalDatePicker
          placeholder="Start Date"
          value={crud.filterValues?.start_date || ''}
          onChange={(val) => crud.handleFilterChange('start_date', val)}
          size="sm"
        />
        <span className="text-muted fs-12">to</span>
        <UniversalDatePicker
          placeholder="End Date"
          value={crud.filterValues?.end_date || ''}
          onChange={(val) => crud.handleFilterChange('end_date', val)}
          size="sm"
        />
      </div>
    ),
    [crud]
  );

  return (
    <ModuleGuard
      config={SALARY_ADVANCE_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={SALARY_ADVANCE_MANAGEMENT_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Universal Declarative CRUD Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            utilsApi={salaryAdvanceApi.getUtils}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
            canExport={can.export}
            onExportClick={() =>
              router.push(
                `/salary/salary-advance-reports${company ? `?company=${company}` : ''}`
              )
            }
            extraFilters={extraFilters}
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
                onView={handleViewRepaymentAdvance}
                onClose={() => setShowStats(false)}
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
            onRowClick={recordActions.handleView}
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
      <BulkDisburseModal
        show={bulkDisburseModal.open}
        onHide={bulkDisburseModal.hide}
        rows={bulkRows}
        onDisburseBatch={salaryAdvanceApi.disburseBatch}
        sources={advancePaymentSources}
        companyId={company}
        noun="advance"
        title="Disburse Selected Advances"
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
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}