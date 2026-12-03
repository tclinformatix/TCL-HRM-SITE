'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudFilterPanel,
  CrudHeaderActions,
  KpiTile,
  ModuleActionModals,
  ModuleGuard,
  PageTitle,
  SmartTableSection,
  showToast,
  useCrudList,
  useModal,
} from '@/core';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { formatCurrency } from '@/utils/numberFormatter';

import { PAYROLL_RUN_MANAGEMENT_CONFIG } from './config/module.config';
import CostCenterAssignmentAlert from './components/CostCenterAssignmentAlert';
import CreatePayrollRunModal from './modals/CreatePayrollRunModal';
import AssignCostCentersModal from './modals/AssignCostCentersModal';
import ExportPayPeriodSummaryModal from './modals/ExportPayPeriodSummaryModal';
import SimulatePayrollModal from './modals/SimulatePayrollModal';
import { payrollRunApi } from './utils/payrollRunApi';
import { payrollCostCenterApi } from './utils/payrollCostCenterApi';
import { usePayrollRunTableConfig } from './hooks/usePayrollRunTableConfig';

/**
 * The run's lifecycle as a strip of clickable stages. Clicking a stage filters the
 * table to it; clicking it again clears the filter.
 */
const PIPELINE = [
  { status: 'DRAFT', label: 'Draft', icon: 'solar:document-add-broken', variant: 'secondary' },
  { status: 'CALCULATED', label: 'Calculated', icon: 'solar:calculator-broken', variant: 'info' },
  { status: 'FINALIZED', label: 'Finalized', icon: 'solar:check-read-broken', variant: 'primary' },
  { status: 'APPROVED', label: 'Awaiting Pay', icon: 'solar:card-send-broken', variant: 'warning' },
  { status: 'PAID', label: 'Paid', icon: 'solar:wallet-money-broken', variant: 'success' },
];

export default function PayrollRunManagementPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const crud = useCrudList(PAYROLL_RUN_MANAGEMENT_CONFIG, payrollRunApi);
  const { can, company, companies, filterValues, recordActions } = crud;

  const createModal = useModal();
  const exportPayPeriodModal = useModal();
  const simulateModal = useModal();
  const assignCostCentersModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const { can: disbursementCan } = usePayrollDisbursementPermissions();

  const openDisbursement = useCallback(
    (row) => {
      if (!row?.id) return;
      router.push(`/payroll/payroll-disbursement/${row.id}?company_id=${company}`);
    },
    [router, company]
  );

  const { columns, actions } = usePayrollRunTableConfig({
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
    onDisburse: disbursementCan.markAsPay ? openDisbursement : null,
  });

  // Pipeline summary: counts every status under the remaining filters
  const activeStatus = filterValues?.status || '';
  const summaryParams = useMemo(() => {
    const { status: _ignored, ...rest } = filterValues || {};
    return rest;
  }, [filterValues]);

  const { data: statusSummary = null } = useQuery({
    queryKey: ['payroll-run-management', 'status-summary', company, summaryParams],
    queryFn: () =>
      payrollRunApi
        .statusSummary({ company_id: company, ...summaryParams })
        .catch(() => null),
    enabled: Boolean(company && !crud.companyLoading && can.view),
    staleTime: 30 * 1000,
  });

  const toggleStatus = useCallback(
    (status) => {
      crud.handleFilterChange('status', activeStatus === status ? '' : status);
    },
    [activeStatus, crud]
  );

  // Payroll accounting readiness (unassigned cost centres in ERP)
  const {
    data: accountingStatus = { unassignedCount: 0, missingAccounts: [] },
    isLoading: accountingLoading,
    refetch: refetchAccountingStatus,
  } = useQuery({
    queryKey: ['payroll-run-management', 'cost-center-unassigned', company],
    queryFn: async () => {
      try {
        const res = await payrollCostCenterApi.getUnassigned(company);
        return { unassignedCount: res?.count || 0, missingAccounts: [] };
      } catch {
        // Unconfigured ERP accounting or unreachable ERP should never block run listing.
        return { unassignedCount: 0, missingAccounts: [] };
      }
    },
    enabled: Boolean(company && !crud.companyLoading && can.view),
    staleTime: 60 * 1000,
  });

  const handleCreate = async (data) => {
    setSubmitting(true);
    try {
      const res = await payrollRunApi.create(data);
      showToast('Payroll run created successfully.', 'success');
      createModal.hide();
      await queryClient.invalidateQueries({ queryKey: ['payroll-run-management'] });
      if (res?.id) {
        router.push(`/payroll/payroll-run-management/${res.id}?company_id=${company}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      showToast(err?.message || 'Failed to create payroll run.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const unassignedCount = accountingStatus?.unassignedCount || 0;

  return (
    <ModuleGuard
      config={PAYROLL_RUN_MANAGEMENT_CONFIG}
      can={can}
      loading={crud.permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={PAYROLL_RUN_MANAGEMENT_CONFIG.title} />

      {company && (
        <Row className="g-2 mb-3">
          {PIPELINE.map((stage) => {
            const entry = statusSummary?.statuses?.[stage.status];
            const selected = activeStatus === stage.status;
            return (
              <Col xs={6} md={4} xl key={stage.status}>
                <KpiTile
                  label={stage.label}
                  value={entry?.count ?? 0}
                  icon={stage.icon}
                  variant={stage.variant}
                  sub={formatCurrency(entry?.net || 0)}
                  onClick={() => toggleStatus(stage.status)}
                  title={
                    selected
                      ? 'Showing only this stage — click to clear'
                      : `Show ${stage.label.toLowerCase()} runs`
                  }
                  className={selected ? `border-${stage.variant} border-2 shadow-sm` : ''}
                />
              </Col>
            );
          })}
          <Col xs={12} md={4} xl>
            <KpiTile
              label="All Runs"
              value={statusSummary?.total_count ?? 0}
              icon="solar:layers-minimalistic-broken"
              variant="dark"
              sub={`${formatCurrency(statusSummary?.total_net || 0)} net`}
              onClick={activeStatus ? () => toggleStatus(activeStatus) : undefined}
              title={activeStatus ? 'Clear the stage filter' : undefined}
            />
          </Col>
        </Row>
      )}

      <CrudFilterPanel
        {...crud.filterProps}
        guideId="payroll.runManagement.filters"
        defaultCollapsed={false}
      />

      <Row className="g-0 mb-2">
        <Col xs={12}>
          <CrudHeaderActions
            config={PAYROLL_RUN_MANAGEMENT_CONFIG}
            guideId="payroll.runManagement.filters"
            hasFilters={crud.totalFilterCount > 0}
            activeFilterCount={crud.activeFilterCount}
            onResetFilters={crud.handleResetFilters}
            canCreate={Boolean(can.create && company)}
            onCreateClick={createModal.show}
            createLabel={PAYROLL_RUN_MANAGEMENT_CONFIG.createLabel}
            canAuditViewModel={Boolean(can.auditViewModel && company)}
            onOpenHistory={recordActions.modelHistoryModal.show}
            canExport={false}
            extraActions={
              <>
                {can.simulate && (
                  <AppButton
                    variant="outline-primary"
                    size="sm"
                    onClick={simulateModal.show}
                    disabled={!company}
                    icon="solar:test-tube-broken"
                  >
                    Simulate Payroll
                  </AppButton>
                )}

                {(can.export || can.excel_export) && (
                  <AppButton
                    variant="outline-primary"
                    size="sm"
                    onClick={exportPayPeriodModal.show}
                    disabled={!company}
                    icon="solar:download-minimalistic-broken"
                  >
                    Export by Pay Period
                  </AppButton>
                )}

                <AppButton
                  variant={unassignedCount > 0 ? 'warning' : 'outline-primary'}
                  size="sm"
                  onClick={assignCostCentersModal.show}
                  disabled={!company}
                  icon="bx:been-here"
                >
                  Cost Centres
                  {unassignedCount > 0 && (
                    <span className="badge bg-body-tertiary text-body ms-1">{unassignedCount}</span>
                  )}
                </AppButton>
              </>
            }
          />
        </Col>
      </Row>

      <CostCenterAssignmentAlert
        loading={accountingLoading}
        unassignedCount={unassignedCount}
        missingAccounts={accountingStatus?.missingAccounts || []}
        canAssign={Boolean(can.create)}
        onAssignClick={assignCostCentersModal.show}
      />

      <SmartTableSection
        columns={columns}
        actions={actions}
        can={can}
        onRowClick={recordActions.handleView}
        title="Payroll Runs"
        titleIcon="solar:bill-list-broken"
        emptyText={
          activeStatus
            ? 'No run is at this stage under the current filters.'
            : 'No payroll runs match these filters.'
        }
        guideId="payroll.runManagement.list"
        {...crud.tableProps}
      />

      <CreatePayrollRunModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreate}
        companies={companies}
        preselectedCompany={company}
        submitting={submitting}
      />

      <AssignCostCentersModal
        show={assignCostCentersModal.open}
        onHide={assignCostCentersModal.hide}
        companyReferenceId={company}
        onAssigned={refetchAccountingStatus}
      />

      <ExportPayPeriodSummaryModal
        show={exportPayPeriodModal.open}
        onHide={exportPayPeriodModal.hide}
        company={company}
        initialPayPeriod={filterValues?.pay_period_id || ''}
        can={can}
      />

      <SimulatePayrollModal
        show={simulateModal.open}
        onHide={simulateModal.hide}
        companies={companies}
        companyId={company}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
