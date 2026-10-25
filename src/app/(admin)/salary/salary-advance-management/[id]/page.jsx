'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Col, Row, Card, CardBody } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';

// Architecture Components & Guards
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import CardTabs from '@/components/ui/CardTabs';
import KpiTile from '@/components/ui/KpiTile';
import AppButton from '@/components/ui/AppButton';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import DisbursementVouchersCard from '@/components/accounting/DisbursementVouchersCard';
import DisburseModal from '@/components/accounting/DisburseModal';

// Architecture Hooks
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import useTabState from '@/hooks/useTabState';

// Helpers
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import { voidOutcomeMessage } from '@/utils/disbursementOutcome';

// Module Config & API
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { useSalaryAdvanceDetailsConfig } from '../hooks/useSalaryAdvanceDetailsConfig';

// Modals & Tab Components
import EditSalaryAdvanceModal from '../modals/EditSalaryAdvanceModal';
import RecoveryScheduleTab from '../components/RecoveryScheduleTab';
import EmployeeAdvanceHistoryTab from '../components/EmployeeAdvanceHistoryTab';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

const SUB_TABS = [
  {
    eventKey: 'current',
    label: 'Recovery Schedule',
    icon: 'solar:calendar-broken',
  },
  {
    eventKey: 'past',
    label: 'Employee Advance History',
    icon: 'solar:history-broken',
  },
];

export default function SalaryAdvanceDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

  // 1. RBAC Permissions via Unified Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    SALARY_ADVANCE_MANAGEMENT_CONFIG
  );

  // 2. Details Query via TanStack Query
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadRequest,
  } = useQuery({
    queryKey: [SALARY_ADVANCE_MANAGEMENT_CONFIG.queryKey, 'details', requestId],
    queryFn: () => salaryAdvanceApi.getById(requestId),
    enabled: Boolean(requestId && can?.view),
  });

  // 3. Employee Statistics Query (Recovery schedule + advance history)
  const {
    data: employeeStats,
    isLoading: statsLoading,
    refetch: loadStats,
  } = useQuery({
    queryKey: [SALARY_ADVANCE_MANAGEMENT_CONFIG.queryKey, 'stats', requestId],
    queryFn: () => salaryAdvanceApi.getEmployeeStatistics(requestId),
    enabled: Boolean(requestId && can?.view),
  });

  // 4. Disbursements Query
  const {
    data: disbursements,
    isLoading: disbursementsLoading,
    error: disbursementsError,
    refetch: loadDisbursements,
  } = useQuery({
    queryKey: [SALARY_ADVANCE_MANAGEMENT_CONFIG.queryKey, 'disbursements', requestId],
    queryFn: () => salaryAdvanceApi.getDisbursements(requestId),
    enabled: Boolean(requestId && can?.view),
  });

  // 5. Modals & Actions
  const editModal = useModal();
  const markAsPaidModal = useModal();
  const [activeTab, setActiveTab] = useTabState('tab', 'current');
  const [markPaidLoading, setMarkPaidLoading] = useState(false);
  const [voiding, setVoiding] = useState(false);

  const urlParams = new URLSearchParams();
  if (companyId) urlParams.set('company_id', String(companyId));
  const fallbackUrl = `${SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;

  const recordActions = useRecordActions({
    modelName: SALARY_ADVANCE_MANAGEMENT_CONFIG.modelName,
    basePath: SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath,
    selectedCompany: companyId || details?.company_id || details?.company,
    historyApiFn: salaryAdvanceApi.getHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_name ||
      'Salary Advance',
  });

  // 6. Universal Workflow Actions Hook
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: SALARY_ADVANCE_MANAGEMENT_CONFIG,
    api: salaryAdvanceApi,
    recordId: requestId,
    onSuccess: async () => {
      await Promise.all([loadRequest(), loadStats(), loadDisbursements()]);
    },
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(requestId),
    },
  });

  // 7. Declarative Details Config
  const { sections } = useSalaryAdvanceDetailsConfig({ details });

  // 8. Custom Handlers: Disburse, Void, Statement
  const handleConfirmMarkAsPaid = async (id, payload = {}) => {
    setMarkPaidLoading(true);
    try {
      const res = await salaryAdvanceApi.disburse(id, payload);
      showToast(
        res?.voucher_no
          ? `Advance disbursed. Voucher ${res.voucher_no} posted.`
          : 'Salary advance disbursed successfully.',
        'success'
      );
      markAsPaidModal.hide();
      await Promise.all([loadRequest(), loadDisbursements()]);
    } catch (err) {
      showToast(err.message || 'Failed to disburse the advance.', 'danger');
    } finally {
      setMarkPaidLoading(false);
    }
  };

  const handleVoidDisbursement = async (disbursementId, payload) => {
    setVoiding(true);
    try {
      const res = await salaryAdvanceApi.voidDisbursement(disbursementId, payload);
      showToast(voidOutcomeMessage(res), 'success');
      await Promise.all([loadRequest(), loadDisbursements()]);
    } catch (err) {
      showToast(err.message || 'Failed to void the disbursement.', 'danger');
    } finally {
      setVoiding(false);
    }
  };

  const handleDownloadStatement = useCallback(() => {
    if (!details?.id) return;
    try {
      openPdfPreview({ path: salaryAdvanceApi.statementPdfPath(details.id) });
    } catch (err) {
      showToast(err.message || 'Could not open the advance statement.', 'danger');
    }
  }, [details?.id]);

  // Derived KPI figures
  const totalAmount = parseFloat(details?.advance_amount) || 0;
  const totalRecovered = parseFloat(details?.total_recovered) || 0;
  const remainingBalance = details?.remaining_balance !== undefined
    ? parseFloat(details.remaining_balance)
    : totalAmount - totalRecovered;
  const recoveryProgress = totalAmount > 0 ? ((totalRecovered / totalAmount) * 100).toFixed(1) : '0';

  const employeeName = details?.employee_details?.employee_full_name || details?.employee_name || 'Salary Advance';
  const employeeId = details?.employee_details?.employee_id || details?.employee || '';
  const effectiveCompanyId = details?.company_id || details?.company || companyId;

  const currentAdvance = employeeStats?.current_advance || details;
  const periodBreakdown = employeeStats?.current_advance?.period_breakdown || [];
  const otherAdvances = employeeStats?.other_advances || [];
  const lifetimeSummary = employeeStats?.summary;

  return (
    <DetailsStateGuard
      config={SALARY_ADVANCE_MANAGEMENT_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Standardized Details Header */}
      <DetailsHeader
        title={employeeName}
        subtitle={`Employee ID: ${employeeId || '—'} | Advance Amount: ${formatCurrency(details?.advance_amount)}`}
        status={details?.status}
        status_display={details?.status_display}
        fallbackUrl={fallbackUrl}
        actions={['edit', 'submit', 'approve', 'reject', 'delete', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={SALARY_ADVANCE_MANAGEMENT_CONFIG}
        api={salaryAdvanceApi}
        isHrm={true}
        showSignatory={false}
      >
        {/* Disburse Action (gated on status and can.disburse) */}
        {details?.can_mark_as_paid && can.disburse && (
          <AppButton
            variant="soft-primary"
            size="sm"
            onClick={markAsPaidModal.show}
            icon="solar:card-send-broken"
            disabled={disbursementsLoading || Boolean(disbursementsError)}
            title={
              disbursementsError
                ? `${disbursementsError} Reload page to try again.`
                : undefined
            }
          >
            Disburse
          </AppButton>
        )}

        {/* Advance Statement PDF Preview */}
        <AppButton
          variant="soft-secondary"
          size="sm"
          onClick={handleDownloadStatement}
          icon="solar:printer-broken"
        >
          Statement PDF
        </AppButton>

        {/* Download Formal Application */}
        <DownloadApplicationButton
          basePath="/api/service_payroll/salary-advances"
          recordId={details?.id}
        />
      </DetailsHeader>

      {/* Top Level Financial Metric KPI Cards */}
      <Row className="g-3 mb-3">
        <Col xl={3} md={6}>
          <KpiTile
            label="Advance Amount"
            value={formatCurrency(totalAmount)}
            icon="solar:money-bag-broken"
            variant="primary"
            sub={`Approved: ${details?.approved_at ? details.approved_at.split('T')[0] : '—'}`}
          />
        </Col>
        <Col xl={3} md={6}>
          <KpiTile
            label="Total Recovered"
            value={formatCurrency(totalRecovered)}
            icon="solar:wallet-money-broken"
            variant="success"
            sub={`From payroll deductions`}
          />
        </Col>
        <Col xl={3} md={6}>
          <KpiTile
            label="Outstanding Balance"
            value={formatCurrency(remainingBalance)}
            icon="solar:hand-money-broken"
            variant={remainingBalance > 0 ? 'warning' : 'success'}
            sub={remainingBalance <= 0 ? 'Fully settled' : 'Remaining to recover'}
          />
        </Col>
        <Col xl={3} md={6}>
          <KpiTile
            label="Recovery Progress"
            value={`${recoveryProgress}%`}
            icon="solar:chart-2-broken"
            variant={parseFloat(recoveryProgress) >= 100 ? 'success' : 'info'}
            sub={isSinglePeriod(details) ? 'Repaid from one salary' : `${details?.recovery_installments || 1} installments total`}
          />
        </Col>
      </Row>

      {/* Declarative Details Grid */}
      <DetailsGrid sections={sections} />

      {/* Tabs: Recovery Schedule & Employee Advance History */}
      <Card className="mt-4">
        <CardBody className="p-0">
          <CardTabs
            tabs={SUB_TABS}
            activeKey={activeTab}
            onSelect={setActiveTab}
          />
          <div className="p-3">
            {activeTab === 'current' && (
              <RecoveryScheduleTab
                advance={currentAdvance}
                breakdown={periodBreakdown}
                loading={statsLoading}
                companyId={effectiveCompanyId}
              />
            )}
            {activeTab === 'past' && (
              <EmployeeAdvanceHistoryTab
                advances={otherAdvances}
                summary={lifetimeSummary}
                companyId={effectiveCompanyId}
                loading={statsLoading}
              />
            )}
          </div>
        </CardBody>
      </Card>

      {/* Ledger Disbursed Vouchers Section */}
      <div className="mt-4">
        <DisbursementVouchersCard
          disbursements={disbursements}
          loading={disbursementsLoading}
          error={disbursementsError}
          noun="advance"
          onVoid={can.disburse ? handleVoidDisbursement : null}
          voiding={voiding}
        />
      </div>

      {/* Edit Salary Advance Modal */}
      <EditSalaryAdvanceModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        companyId={effectiveCompanyId}
        onSubmit={async (payload) => {
          try {
            await salaryAdvanceApi.update(requestId, payload);
            showToast('Salary advance updated successfully.', 'success');
            editModal.hide();
            await loadRequest();
          } catch (err) {
            showToast(err.message || 'Failed to update salary advance.', 'danger');
          }
        }}
      />

      {/* Single Disbursement Modal */}
      <DisburseModal
        show={markAsPaidModal.open}
        onHide={markAsPaidModal.hide}
        record={details}
        sources={advancePaymentSources}
        loading={markPaidLoading}
        onConfirm={handleConfirmMarkAsPaid}
        noun="advance"
        companyId={effectiveCompanyId}
      />

      {/* Global Module Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
