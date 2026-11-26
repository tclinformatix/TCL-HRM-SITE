'use client';

import React, { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Alert, Col, Row, Card, CardBody } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';

// Architecture Components & Guards
import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import CardTabs from '@/components/ui/CardTabs';
import KpiTile from '@/components/ui/KpiTile';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import DisbursementVouchersCard from '@/components/accounting/DisbursementVouchersCard';
import DisburseModal from '@/components/accounting/DisburseModal';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';

// Architecture Hooks
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import useTabState from '@/hooks/useTabState';

// Helpers & APIs
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import {
  sharedVoucherRefusal,
  voidErrorMessage,
  voidOutcomeMessage,
} from '@/utils/disbursementOutcome';
import { payrollDisbursementApi } from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { bankAdviceApi } from '@/utils/bankAdviceApi';

// Module Config & API
import { SALARY_ADVANCE_MANAGEMENT_CONFIG } from '../config/module.config';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { useSalaryAdvanceDetailsConfig } from '../hooks/useSalaryAdvanceDetailsConfig';

// Modals & Tab Components
import EditSalaryAdvanceModal from '../modals/EditSalaryAdvanceModal';
import RecoveryScheduleTab from '../components/RecoveryScheduleTab';
import EmployeeAdvanceHistoryTab from '../components/EmployeeAdvanceHistoryTab';
import { isSinglePeriod } from '@/components/payroll/advance/recoveryPlan';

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
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

  // 1. RBAC Permissions via Unified Store (Details scope)
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    SALARY_ADVANCE_MANAGEMENT_CONFIG,
    SALARY_ADVANCE_MANAGEMENT_CONFIG.detailsPermissions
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

  // Converting to a salary payment: the payroll disbursement window, fixed to this employee
  // and this amount, paying from the approved run.
  const convertModal = useModal();
  const [converting, setConverting] = useState(false);
  const [convertSettings, setConvertSettings] = useState(null);
  const [convertAdvices, setConvertAdvices] = useState([]);

  const effectiveCompanyId = details?.company_id || details?.company || companyId;

  const urlParams = new URLSearchParams();
  if (companyId) urlParams.set('company_id', String(companyId));
  const fallbackUrl = `${SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;

  const recordActions = useRecordActions({
    modelName: SALARY_ADVANCE_MANAGEMENT_CONFIG.modelName,
    basePath: SALARY_ADVANCE_MANAGEMENT_CONFIG.basePath,
    selectedCompany: effectiveCompanyId,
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

  // 8. Custom Handlers: Disburse, Convert, Void, Statement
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

  const conversion = details?.conversion?.available ? details.conversion : null;

  const openConvert = async () => {
    setConverting(true);
    try {
      const [settings, adviceData] = await Promise.all([
        payrollDisbursementApi.settings(effectiveCompanyId).catch(() => null),
        conversion?.run?.id
          ? bankAdviceApi.list({ payroll_run_id: conversion.run.id }).catch(() => [])
          : [],
      ]);
      setConvertSettings(settings);
      setConvertAdvices(Array.isArray(adviceData) ? adviceData : []);
      convertModal.show();
    } finally {
      setConverting(false);
    }
  };

  const convertRows = useMemo(
    () =>
      conversion
        ? [
            {
              id: details?.employee_details?.employee_id || details?.employee,
              employee_full_name:
                details?.employee_details?.employee_full_name || details?.employee_name,
              is_paid: false,
              net_salary: conversion.run?.net_salary,
              amount_paid: conversion.run?.amount_paid,
              // What the conversion pays — the server fixes it (the advance's remainder, capped
              // at what the salary still owes), so the window shows exactly that rather than the whole salary.
              outstanding: conversion.amount,
              on_hold: false,
              hold_reason: '',
              location_name: details?.employee_details?.company_name || 'Unassigned',
              payment_method: '',
            },
          ]
        : [],
    [conversion, details]
  );

  const handleConvert = async (payload) => {
    setConverting(true);
    try {
      const res = await salaryAdvanceApi.convertToSalaryPayment(requestId, payload);
      showToast(
        res?.note || `Paid ${formatCurrency(res?.converted_amount)} as part of the salary.`,
        res?.note ? 'warning' : 'success'
      );
      convertModal.hide();
      await Promise.all([loadRequest(), loadDisbursements()]);
    } catch (err) {
      showToast(err.message || 'The conversion did not go through. Nothing was paid.', 'danger');
    } finally {
      setConverting(false);
    }
  };

  // Undo a disbursement that should not have happened. Reverses the voucher, cancels any
  // cheque and returns its leaf, reverses the bank transaction — and is refused once payroll
  // has recovered anything, because unwinding that is a payroll correction.
  const handleVoidDisbursement = async (disbursementId, payload) => {
    setVoiding(true);
    try {
      const res = await salaryAdvanceApi.voidDisbursement(disbursementId, payload);
      showToast(voidOutcomeMessage(res), 'success');
      await Promise.all([loadRequest(), loadDisbursements()]);
    } catch (err) {
      // A batch voucher pays other people too: hand it back to the card, which asks to
      // void them all, rather than showing the refusal as a dead end.
      const shared = sharedVoucherRefusal(err);
      if (shared) return { sharedVoucher: shared };
      showToast(voidErrorMessage(err), 'danger');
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
  const remainingBalance =
    details?.remaining_balance !== undefined
      ? parseFloat(details.remaining_balance)
      : totalAmount - totalRecovered;
  // A converted advance was paid as salary: it is settled, not recovered.
  const isConverted = details?.status === 'CONVERTED';
  const recoveryProgress = isConverted
    ? '100.0'
    : totalAmount > 0
      ? ((totalRecovered / totalAmount) * 100).toFixed(1)
      : '0';

  const employeeName =
    details?.employee_details?.employee_full_name || details?.employee_name || 'Salary Advance';
  const employeeId = details?.employee_details?.employee_id || details?.employee || '';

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
        actions={SALARY_ADVANCE_MANAGEMENT_CONFIG.detailsActions}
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
                ? `${disbursementsError?.message || disbursementsError} Reload the page to try again.`
                : undefined
            }
          >
            Disburse
          </AppButton>
        )}

        {/* Convert to Salary Payment when the period's payroll is already approved */}
        {conversion && can.disburse && (
          <AppButton
            variant="primary"
            size="sm"
            onClick={openConvert}
            icon="solar:wallet-money-broken"
            loading={converting}
            title={`The ${conversion.run?.period} payroll is approved, so this advance is paid as part of that salary.`}
          >
            Convert to Salary Payment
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

      {/* Conversion Banner */}
      {conversion && (
        <Alert
          variant="info"
          className="d-flex flex-wrap align-items-center gap-2 fs-13"
          data-testid="conversion-banner"
        >
          <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0" />
          <span className="flex-grow-1">
            The <strong>{conversion.run?.period}</strong> payroll ({conversion.run?.name}) was
            approved before this advance was paid out, so it can no longer be disbursed and
            recovered from that salary. It is paid as part of the salary instead:{' '}
            <strong>{formatCurrency(conversion.amount)}</strong>
            {Number(conversion.amount) < Number(conversion.undisbursed)
              ? ` of the ${formatCurrency(conversion.undisbursed)} left, as that is all the salary still owes.`
              : '.'}
          </span>
        </Alert>
      )}

      {/* Emergency Source Link Banner */}
      {details?.emergency_source && (
        <Alert variant="light" className="border d-flex align-items-center gap-2 fs-13 py-2 mb-3">
          <IconifyIcon icon="solar:link-round-broken" className="text-primary fs-18 flex-shrink-0" />
          <span>
            Raised for{' '}
            <Link href={`/salary/emergency-advance-payouts/${details.emergency_source.id}`}>
              Emergency request #{details.emergency_source.id}
            </Link>
            <span className="text-muted ms-1">
              ({details.emergency_source.pay_period_name},{' '}
              {formatCurrency(details.emergency_source.amount)})
            </span>
          </span>
        </Alert>
      )}

      {/* Top Level Financial Metric KPI Cards */}
      <Row className="g-3 mb-3">
        <Col xl={3} md={6}>
          <KpiTile
            label="Advance Amount"
            value={formatCurrency(totalAmount)}
            icon="solar:money-bag-broken"
            variant="primary"
            sub={
              details?.disbursed_total !== undefined
                ? `Disbursed: ${formatCurrency(details.disbursed_total)}`
                : `Approved: ${details?.approved_at ? details.approved_at.split('T')[0] : '—'}`
            }
          />
        </Col>
        <Col xl={3} md={6}>
          <KpiTile
            label="Total Recovered"
            value={formatCurrency(totalRecovered)}
            icon="solar:wallet-money-broken"
            variant="success"
            sub={
              isConverted
                ? `Paid as salary${details?.converted_amount ? ` (${formatCurrency(details.converted_amount)})` : ''}`
                : 'From payroll deductions'
            }
          />
        </Col>
        <Col xl={3} md={6}>
          <KpiTile
            label="Outstanding Balance"
            value={formatCurrency(remainingBalance)}
            icon="solar:hand-money-broken"
            variant={remainingBalance > 0 && !isConverted ? 'warning' : 'success'}
            sub={
              isConverted
                ? 'Settled via salary conversion'
                : remainingBalance <= 0
                  ? 'Fully settled'
                  : 'Remaining to recover'
            }
          />
        </Col>
        <Col xl={3} md={6}>
          <KpiTile
            label="Recovery Progress"
            value={`${recoveryProgress}%`}
            icon="solar:chart-2-broken"
            variant={parseFloat(recoveryProgress) >= 100 ? 'success' : 'info'}
            sub={
              isConverted
                ? 'Nothing to recover'
                : isSinglePeriod(details)
                  ? 'Repaid from one salary'
                  : `${details?.recovery_installments || 1} installments total`
            }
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
          data={disbursements}
          companyId={effectiveCompanyId}
          loading={disbursementsLoading}
          title="Disbursement & Ledger Voucher"
          onVoid={handleVoidDisbursement}
          voiding={voiding}
          canVoid={Boolean(can.disburse)}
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

      {/* Convert Advance to Salary Payment Modal */}
      {conversion && (
        <PayrollDisbursementModal
          show={convertModal.open}
          onHide={convertModal.hide}
          onSubmit={handleConvert}
          submitting={converting}
          title={`Pay advance as ${conversion.run?.period} salary`}
          employees={convertRows}
          roster={convertRows}
          initialSelection={convertRows.map((row) => row.id)}
          allowPartial={false}
          lockSelection
          companyId={effectiveCompanyId}
          settings={convertSettings}
          advices={convertAdvices}
        />
      )}

      {/* Single Disbursement Modal */}
      <DisburseModal
        show={markAsPaidModal.open}
        onHide={markAsPaidModal.hide}
        onConfirm={(payload) => handleConfirmMarkAsPaid(requestId, payload)}
        submitting={markPaidLoading}
        title="Disburse Salary Advance"
        defaultMethod="CASH"
        recoveryNote="Payroll recovers what has been disbursed so far, from the recovery period on"
        companyId={effectiveCompanyId}
        sources={advancePaymentSources}
        subject={{
          outstanding: disbursements?.outstanding_to_disburse ?? details?.advance_amount,
          employeeName,
          employeeId,
        }}
      />

      {/* Global Module Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
