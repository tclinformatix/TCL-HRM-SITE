'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Col, Row, Card, CardBody } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';

// Architecture Components & Guards
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import PageTitle from '@/components/ui/PageTitle';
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
import useTabState from '@/hooks/useTabState';

// Helpers
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import { showToast } from '@/utils/toast';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { loanPaymentSources } from '@/utils/paymentSourceApi';
import { voidOutcomeMessage } from '@/utils/disbursementOutcome';

// Module Config & API
import { LOAN_MANAGEMENT_CONFIG } from '../config/module.config';
import { loanApi } from '../utils/loanApi';
import { useLoanDetailsConfig } from '../hooks/useLoanDetailsConfig';

// Modals & Tab Components
import EditLoanModal from '../modals/EditLoanModal';
import RepaymentScheduleTab from '../components/RepaymentScheduleTab';
import EmployeeLoanHistoryTab from '../components/EmployeeLoanHistoryTab';
import AmortizationScheduleTab from '../components/AmortizationScheduleTab';

const BASE_SUB_TABS = [
  {
    eventKey: 'current',
    label: 'Repayment Schedule',
    icon: 'solar:calendar-broken',
  },
  {
    eventKey: 'past',
    label: 'Employee Loan History',
    icon: 'solar:history-broken',
  },
];

const AMORTIZATION_TAB = {
  eventKey: 'amortization',
  label: 'Amortization Schedule',
  icon: 'solar:chart-2-broken',
};

export default function LoanDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

  // 1. RBAC Permissions via Unified Store
  const { loading: permissionsLoading, can } = useFeaturePermissions(LOAN_MANAGEMENT_CONFIG);

  // 2. Details Query via TanStack Query
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [LOAN_MANAGEMENT_CONFIG.queryKey, 'details', requestId],
    queryFn: () => loanApi.getById(requestId),
    enabled: Boolean(requestId && can?.view !== false),
  });
  const loadRequest = loadDetails;

  // 3. Employee Statistics Query (Repayment schedule + loan history)
  const {
    data: employeeStats,
    isLoading: statsLoading,
    refetch: loadStats,
  } = useQuery({
    queryKey: [LOAN_MANAGEMENT_CONFIG.queryKey, 'stats', requestId],
    queryFn: () => loanApi.getEmployeeStatistics(requestId),
    enabled: Boolean(requestId && can?.view !== false),
  });

  // 4. Disbursements Query
  const {
    data: disbursements,
    isLoading: disbursementsLoading,
    error: disbursementsError,
    refetch: loadDisbursements,
  } = useQuery({
    queryKey: [LOAN_MANAGEMENT_CONFIG.queryKey, 'disbursements', requestId],
    queryFn: () => loanApi.getDisbursements(requestId),
    enabled: Boolean(requestId && can?.view !== false),
  });

  // 5. Amortization Schedule Query
  const {
    data: amortization,
    isLoading: amortizationLoading,
    refetch: loadAmortization,
  } = useQuery({
    queryKey: [LOAN_MANAGEMENT_CONFIG.queryKey, 'amortization', requestId],
    queryFn: async () => {
      try {
        return await loanApi.getInstallmentSchedule(requestId);
      } catch {
        return null;
      }
    },
    enabled: Boolean(requestId && can?.view !== false),
  });

  // 6. Navigation & Modals
  const fallbackUrl = `${LOAN_MANAGEMENT_CONFIG.basePath}${companyId ? `?company_id=${companyId}` : ''}`;
  const editModal = useModal();
  const disburseModal = useModal();
  const [activeTab, setActiveTab] = useTabState('tab', 'current');
  const [updating, setUpdating] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [disbursing, setDisbursing] = useState(false);
  const [voiding, setVoiding] = useState(false);

  // Record actions (Delete, History)
  const recordActions = useRecordActions({
    modelName: LOAN_MANAGEMENT_CONFIG.modelName,
    basePath: LOAN_MANAGEMENT_CONFIG.basePath,
    selectedCompany: companyId || details?.company_id,
    deleteApiFn: loanApi.delete,
    historyApiFn: loanApi.getHistory,
    modelHistoryApiFn: loanApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      'Loan Request',
    onDeleteSuccess: () => {
      router.push(fallbackUrl);
    },
  });

  // 7. Update Handler
  const handleUpdate = async (formData) => {
    setUpdating(true);
    setFormErrors({});
    try {
      await loanApi.update(requestId, formData);
      showToast('Loan updated successfully.', 'success');
      editModal.hide();
      await Promise.all([loadDetails(), loadStats(), loadAmortization()]);
    } catch (err) {
      showToast(err.message || 'Failed to update loan.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') {
          setFormErrors(parsed);
        }
      } catch (e) {}
    } finally {
      setUpdating(false);
    }
  };

  // 8. Disburse Handler
  const handleDisburse = async (payload) => {
    setDisbursing(true);
    try {
      const res = await loanApi.disburse(requestId, payload);
      showToast(
        res?.voucher_no
          ? `Loan disbursed. Voucher ${res.voucher_no} posted.`
          : 'Loan disbursed successfully.',
        'success'
      );
      disburseModal.hide();
      await Promise.all([loadDetails(), loadDisbursements(), loadStats(), loadAmortization()]);
    } catch (err) {
      showToast(err.message || 'Failed to disburse the loan.', 'danger');
    } finally {
      setDisbursing(false);
    }
  };

  // 9. Void Disbursement Handler
  const handleVoidDisbursement = async (disbursementId, payload) => {
    setVoiding(true);
    try {
      const res = await loanApi.voidDisbursement(disbursementId, payload);
      showToast(voidOutcomeMessage(res), 'success');
      await Promise.all([loadDetails(), loadDisbursements(), loadStats(), loadAmortization()]);
    } catch (err) {
      showToast(err.message || 'Failed to void the disbursement.', 'danger');
    } finally {
      setVoiding(false);
    }
  };

  // 10. Signatory Action Handler
  const handleSignatorySuccess = useCallback(async () => {
    await Promise.all([loadDetails(), loadStats(), loadDisbursements(), loadAmortization()]);
  }, [loadDetails, loadStats, loadDisbursements, loadAmortization]);

  // 10. Statement Download Handler
  const handleDownloadStatement = useCallback(() => {
    if (!details?.id) return;
    try {
      openPdfPreview({ path: loanApi.statementPdfPath(details.id) });
    } catch (err) {
      showToast(err.message || 'Could not open the loan statement.', 'danger');
    }
  }, [details?.id]);

  // 11. Declarative Details Config
  const { sections } = useLoanDetailsConfig({ details });

  // Disbursement conditions
  const disbursableStatus = ['APPROVED', 'DISBURSED', 'ACTIVE'].includes(
    String(details?.status || '').toUpperCase()
  );
  const nothingLeftToPay =
    disbursements !== null &&
    disbursements !== undefined &&
    parseFloat(disbursements?.outstanding_to_disburse ?? 0) <= 0;
  const canDisburse = can?.disburse && disbursableStatus && !nothingLeftToPay;

  // KPI Calculations
  const progress = details
    ? ((parseFloat(details.total_paid) || 0) / (parseFloat(details.loan_amount) || 1)) * 100
    : 0;

  // Tab calculations
  const currentLoan = employeeStats?.current_loan || details;
  const periodBreakdown = employeeStats?.current_loan?.period_breakdown || [];
  const otherLoans = employeeStats?.other_loans || [];
  const lifetimeSummary = employeeStats?.summary;
  const hasAmortization = (amortization?.schedule?.length || 0) > 0;
  const subTabs = hasAmortization ? [...BASE_SUB_TABS, AMORTIZATION_TAB] : BASE_SUB_TABS;

  return (
    <DetailsStateGuard
      config={LOAN_MANAGEMENT_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      <PageTitle title="Loan Details" />

      {/* Universal Declarative Details Header */}
      <DetailsHeader
        title={details?.employee_details?.employee_full_name || details?.employee_name || 'Loan Request'}
        subtitle={
          details
            ? `Employee ID: ${details.employee_details?.employee_id || details?.employee} | Loan Amount: ${formatCurrency(details.loan_amount)}`
            : ''
        }
        status={details?.status}
        fallbackUrl={fallbackUrl}
        actions={['edit', 'delete', 'history']}
        record={details}
        can={can}
        handlers={{
          edit: editModal.show,
          delete: recordActions.deleteConfirmModal.show,
          history: () => recordActions.recordHistoryModal.show(details),
        }}
        config={LOAN_MANAGEMENT_CONFIG}
        api={loanApi}
        isHrm={true}
        onSignatorySuccess={handleSignatorySuccess}
      >
        {/* Loan-Specific Action Strip Extensions */}
        {canDisburse && (
          <AppButton
            variant="success"
            size="sm"
            icon="solar:card-send-broken"
            onClick={disburseModal.show}
            disabled={disbursementsLoading || Boolean(disbursementsError)}
            title={
              disbursementsError
                ? `${disbursementsError?.message || disbursementsError} Reload the page to try again.`
                : undefined
            }
          >
            Disburse
          </AppButton>
        )}
        {can?.export && (
          <AppButton
            variant="outline-secondary"
            size="sm"
            icon="solar:document-text-broken"
            onClick={handleDownloadStatement}
          >
            Loan Statement
          </AppButton>
        )}
        <DownloadApplicationButton
          basePath={LOAN_MANAGEMENT_CONFIG.apiBasePath}
          recordId={details?.id}
        />
      </DetailsHeader>

      {/* KPI Overview Tiles */}
      <Row className="g-2 mb-3">
        <Col xs={6} lg={3}>
          <KpiTile
            label="Loan Amount"
            value={formatCurrency(details?.loan_amount)}
            icon="solar:card-send-broken"
            variant="primary"
            sub={`${details?.total_installments || 0} installments`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Recovered"
            value={formatCurrency(details?.total_paid)}
            icon="solar:card-recive-broken"
            variant="success"
            sub={`${progress.toFixed(1)}% repaid`}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Outstanding"
            value={formatCurrency(details?.remaining_balance)}
            icon="solar:wallet-money-broken"
            variant={parseFloat(details?.remaining_balance) > 0 ? 'danger' : 'success'}
            sub={parseFloat(details?.remaining_balance) > 0 ? 'still to recover' : 'fully repaid'}
          />
        </Col>
        <Col xs={6} lg={3}>
          <KpiTile
            label="Per Period"
            value={formatCurrency(details?.installment_amount)}
            icon="solar:calendar-mark-broken"
            variant="info"
            sub={
              details?.repayment_start_date
                ? `from ${formatDate(details.repayment_start_date, '—')}`
                : 'no start date set'
            }
          />
        </Col>
      </Row>

      {/* Declarative Details Sections Grid */}
      <DetailsGrid sections={sections} />

      {/* Disbursement & Ledger Voucher Section */}
      <Row className="g-3 mt-1">
        <Col md={12}>
          <DisbursementVouchersCard
            data={disbursements}
            companyId={companyId}
            loading={disbursementsLoading}
            title="Disbursement & Ledger Voucher"
            onVoid={handleVoidDisbursement}
            voiding={voiding}
            canVoid={can?.disburse}
          />
        </Col>
      </Row>

      {/* Employee Loan Statistics & Schedule Tabs */}
      <Col md={12} className="mt-3">
        <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
          <CardTabs tabs={subTabs} activeKey={activeTab} onSelect={setActiveTab} />
          <CardBody className="p-3">
            {activeTab === 'amortization' ? (
              <AmortizationScheduleTab data={amortization} loading={amortizationLoading} />
            ) : activeTab === 'current' ? (
              <RepaymentScheduleTab
                loan={currentLoan}
                breakdown={periodBreakdown}
                loading={statsLoading}
                companyId={companyId}
              />
            ) : (
              <EmployeeLoanHistoryTab
                loans={otherLoans}
                summary={lifetimeSummary}
                companyId={companyId}
                loading={statsLoading}
              />
            )}
          </CardBody>
        </Card>
      </Col>

      {/* Modals Orchestration */}
      <DisburseModal
        show={disburseModal.open}
        onHide={disburseModal.hide}
        onConfirm={handleDisburse}
        submitting={disbursing}
        title="Disburse Loan"
        companyId={companyId}
        sources={loanPaymentSources}
        subject={{
          outstanding: disbursements?.outstanding_to_disburse ?? details?.loan_amount,
          employeeName: details?.employee_details?.employee_full_name || details?.employee_name,
          employeeId: details?.employee_details?.employee_id || details?.employee,
        }}
      />

      <EditLoanModal
        show={editModal.open}
        onHide={editModal.hide}
        onSubmit={handleUpdate}
        submitting={updating}
        formErrors={formErrors}
        record={details}
        companyId={companyId}
      />

      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
