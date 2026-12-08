'use client';

import Link from 'next/link';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Col, Row, ProgressBar, Card, CardBody } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { showToast } from '@/utils/toast';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';

// Modals
import EditSalaryAdvanceModal from '../modals/EditSalaryAdvanceModal';
// Replaces the local MarkAsPaidModal: disbursing needs an amount, a date and a bank
// account, and those are the same three questions a loan disbursement asks.
import DisburseModal from '@/components/accounting/DisburseModal';
import PayrollDisbursementModal from '@/components/payroll/PayrollDisbursementModal';
import { payrollDisbursementApi } from '@/app/(admin)/payroll/payroll-disbursement/utils/payrollDisbursementApi';
import { bankAdviceApi } from '@/utils/bankAdviceApi';
import { advancePaymentSources } from '@/utils/paymentSourceApi';
import StatusBadge from '@/components/ui/StatusBadge';
import RecoveryScheduleTab from '../components/RecoveryScheduleTab';
import EmployeeAdvanceHistoryTab from '../components/EmployeeAdvanceHistoryTab';
import DisbursementVouchersCard from '@/components/accounting/DisbursementVouchersCard';
import {
  sharedVoucherRefusal, voidErrorMessage, voidOutcomeMessage,
} from '@/utils/disbursementOutcome';
import { isSinglePeriod, recoveryPlanLabel } from '@/components/payroll/advance/recoveryPlan';

const SUB_TABS = [
  {
    eventKey: 'current',
    label: 'Recovery Schedule',
    icon: 'solar:calendar-broken'
  },
  {
    eventKey: 'past',
    label: 'Employee Advance History',
    icon: 'solar:history-broken'
  }
];



const SalaryAdvanceDetailsPage = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('salary-advance-management', [
    'view',
    'update',
    'delete',
    'audit-view',
    'submit',
    'export',
    'excel_export',
    // Paying money out is its own permission on the backend. The button was gated on
    // `update`, so somebody who could edit an advance was offered an action the API refuses.
    'disburse',
  ]);

  const [details, setDetails] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [markPaidLoading, setMarkPaidLoading] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const [employeeStats, setEmployeeStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [activeTab, setActiveTab] = useTabState('tab', 'current');

  // What actually left the bank, and the ledger voucher it produced.
  const [disbursements, setDisbursements] = useState(null);
  const [disbursementsLoading, setDisbursementsLoading] = useState(false);
  const [disbursementsError, setDisbursementsError] = useState(null);
  const [voiding, setVoiding] = useState(false);

  const editModal = useModal();
  const markAsPaidModal = useModal();
  // Converting to a salary payment: the payroll disbursement window, fixed to this employee
  // and this amount, paying from the approved run.
  const convertModal = useModal();
  const [converting, setConverting] = useState(false);
  const [convertSettings, setConvertSettings] = useState(null);
  const [convertAdvices, setConvertAdvices] = useState([]);



  const loadStats = useCallback(async (advanceId) => {
    if (!advanceId) return;
    setStatsLoading(true);
    try {
      setEmployeeStats(await salaryAdvanceApi.getEmployeeStatistics(advanceId));
    } catch (err) {
      // Surfaced rather than swallowed: this call drives the entire schedule and
      // history section, and a silent console warning is how it went unnoticed
      // that it had been 400-ing on every load for want of `advance_id`.
      showToast(err.message || 'Failed to load the recovery schedule.', 'danger');
      setEmployeeStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadRequest = useCallback(async () => {
    if (!requestId) return;

    setPageLoading(true);
    try {
      const data = await salaryAdvanceApi.getById(requestId);
      setDetails(data);
    } catch (err) {
      showToast(err.message || 'Failed to load salary advance details.', 'danger');
    } finally {
      setPageLoading(false);
    }
  }, [requestId]);

  const loadCompanies = useCallback(async () => {
    try {
      const res = await salaryAdvanceApi.getUtils({ static: 'true' });
      setCompanies(res.companies || []);
    } catch (e) {
      console.error('Failed to load companies in details page:', e);
    }
  }, []);

  const loadDisbursements = useCallback(async () => {
    if (!requestId) return;
    setDisbursementsLoading(true);
    setDisbursementsError(null);
    try {
      setDisbursements(await salaryAdvanceApi.getDisbursements(requestId));
    } catch (err) {
      // Kept and shown, not swallowed — see the same change on the loan details page, where
      // this exact catch is what made the Disburse button silently disappear for a release.
      setDisbursements(null);
      setDisbursementsError(err?.message || "Could not read this advance's disbursements.");
    } finally {
      setDisbursementsLoading(false);
    }
  }, [requestId]);

  // All of them fire together — see the same change on the loan details page.
  useEffect(() => {
    loadRequest();
    loadStats(requestId);
    loadCompanies();
    loadDisbursements();
  }, [loadRequest, loadStats, requestId, loadCompanies, loadDisbursements]);

  const handleUpdate = async (formData) => {
    setUpdating(true);
    setFormErrors({});
    try {
      await salaryAdvanceApi.update(requestId, formData);
      showToast('Salary advance updated successfully.', 'success');
      editModal.hide();
      await loadRequest();
    } catch (err) {
      showToast(err.message || 'Failed to update salary advance.', 'danger');
      try {
        const parsed = JSON.parse(err.message);
        if (parsed && typeof parsed === 'object') {
          setFormErrors(parsed);
        }
      } catch (e) { }
    } finally {
      setUpdating(false);
    }
  };

  // Disburses rather than flipping a status. The old mark-paid endpoint recorded nothing
  // about the payment, so there was no date, amount or account to build an accounting entry
  // from; this posts the ERP voucher and only then marks the advance disbursed.
  const handleConfirmMarkAsPaid = async (id, payload = {}) => {
    setMarkPaidLoading(true);
    try {
      const res = await salaryAdvanceApi.disburse(id, payload);
      showToast(
        res?.voucher_no
          ? `Advance disbursed. Voucher ${res.voucher_no} posted.`
          : 'Salary advance disbursed successfully.',
        'success',
      );
      markAsPaidModal.hide();
      await Promise.all([loadRequest(), loadDisbursements()]);
    } catch (err) {
      // ERP's message names the account to set or the employee needing a cost centre, and
      // the advance is untouched, so it is worth showing in full rather than summarising.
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
        payrollDisbursementApi.settings(companyId).catch(() => null),
        conversion?.run?.id ? bankAdviceApi.list({ payroll_run_id: conversion.run.id }).catch(() => []) : [],
      ]);
      setConvertSettings(settings);
      setConvertAdvices(Array.isArray(adviceData) ? adviceData : []);
      convertModal.show();
    } finally {
      setConverting(false);
    }
  };

  const convertRows = useMemo(() => (conversion ? [{
    id: details?.employee_details?.employee_id || details?.employee,
    employee_full_name: details?.employee_details?.employee_full_name || details?.employee_name,
    is_paid: false,
    net_salary: conversion.run?.net_salary,
    amount_paid: conversion.run?.amount_paid,
    // What the conversion pays — the server fixes it (the advance's remainder, capped at what
    // the salary still owes), so the window shows exactly that rather than the whole salary.
    outstanding: conversion.amount,
    on_hold: false,
    hold_reason: '',
    location_name: details?.employee_details?.company_name || 'Unassigned',
    payment_method: '',
  }] : []), [conversion, details]);

  const handleConvert = async (payload) => {
    setConverting(true);
    try {
      const res = await salaryAdvanceApi.convertToSalaryPayment(requestId, payload);
      showToast(res?.note || `Paid ${formatCurrency(res?.converted_amount)} as part of the salary.`,
        res?.note ? 'warning' : 'success');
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

  // Opens the Advance Statement in its own tab rather than downloading a blob,
  // so the reader sees the document before deciding to save it.
  const handleDownloadStatement = useCallback(() => {
    if (!details?.id) return;
    try {
      openPdfPreview({ path: salaryAdvanceApi.statementPdfPath(details.id) });
    } catch (err) {
      showToast(err.message || 'Could not open the advance statement.', 'danger');
    }
  }, [details?.id]);

  // companyId is defined at the top
  const urlParams = new URLSearchParams();
  if (companyId) urlParams.set('company_id', String(companyId));
  const fallbackUrl = `/salary/salary-advance-management${urlParams.toString() ? '?' + urlParams.toString() : ''}`;

  const handleDeleteSuccess = useCallback(() => {
    router.push(fallbackUrl);
  }, [fallbackUrl, router]);

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Payroll Services"
        title="Salary Advance Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    );
  }

  // A converted advance was paid as salary: it is settled, not recovered.
  const progress = !details ? 0 : details.status === 'CONVERTED' ? 100
    : (((parseFloat(details.total_recovered) || 0) / (parseFloat(details.advance_amount) || 1)) * 100);

  // The statistics endpoint is the authority for the schedule and the history;
  // `details` is only a fallback for the advance's own figures while stats load.
  const currentAdvance = employeeStats?.current_advance || details;
  const periodBreakdown = employeeStats?.current_advance?.period_breakdown || [];
  const otherAdvances = employeeStats?.other_advances || [];
  const lifetimeSummary = employeeStats?.summary;

  // postActions, not extraActions: extraActions renders *before* the shared
  // action strip, which put these to the left of Audit History. Application
  // download stays last, as the rightmost button.
  const postActions = (
    <>
      {/* "Disburse", not "Mark as Paid". The old label described what the button did before
          it posted anything: it flipped a status. It now hands money over, names the account
          it left from, and writes a voucher — and the two are different enough that calling
          it the old thing invites someone to press it expecting the old thing. */}
      {details?.can_mark_as_paid && can.disburse && (
        <AppButton
          variant="soft-primary"
          size="sm"
          onClick={markAsPaidModal.show}
          icon="solar:card-send-broken"
          disabled={disbursementsLoading || Boolean(disbursementsError)}
          title={disbursementsError
            ? `${disbursementsError} Reload the page to try again.`
            : undefined}
        >
          Disburse
        </AppButton>
      )}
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
      <DownloadApplicationButton
        basePath="/api/service_payroll/salary-advances"
        recordId={details?.id}
      />
    </>
  );


  return (
    <PageAccessGuard featureName="salary-advance-management" requiredAction="view">
      <>
        <PageTitle title="Salary Advance Details" />

        <DetailsPageHeader
          record={{
            ...details,
            id: details?.id,
          }}
          title={details?.employee_details?.employee_full_name || details?.employee_name || 'Salary Advance'}
          can={can}
          api={salaryAdvanceApi}
          modelName="Salary Advance"
          isHrm={true}
          setIsEditing={editModal.show}
          fallbackUrl={fallbackUrl}
          onDeleteSuccess={handleDeleteSuccess}
          onWorkflowSuccess={loadRequest}
          historyFetchData={() => salaryAdvanceApi.getHistory(requestId)}
          historyModelName={`Salary Advance #${details?.id}`}
          canUpdate={can.update && details?.can_edit}
          canDelete={can.delete && details?.can_delete}
          exportLabel="Download Advance Statement"
          onExportPdf={handleDownloadStatement}
          postActions={postActions}
          subTitle={details ? `Employee ID: ${details.employee_details?.employee_id || details?.employee} | Advance Amount: ${formatCurrency(details.advance_amount)}` : ''}
        />

        {conversion && (
          <Alert variant="info" className="d-flex flex-wrap align-items-center gap-2 fs-13" data-testid="conversion-banner">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0" />
            <span className="flex-grow-1">
              The <strong>{conversion.run?.period}</strong> payroll ({conversion.run?.name}) was approved before this
              advance was paid out, so it can no longer be disbursed and recovered from that salary.
              It is paid as part of the salary instead: <strong>{formatCurrency(conversion.amount)}</strong>
              {Number(conversion.amount) < Number(conversion.undisbursed)
                ? ` of the ${formatCurrency(conversion.undisbursed)} left, as that is all the salary still owes.`
                : '.'}
            </span>
          </Alert>
        )}

        <Row className="g-3">
          {/* Employee Information */}
          <Col md={6}>
            <DetailsCard title="Employee Information">
              <DetailsField
                label="Employee Name"
                value={details?.employee_details?.employee_full_name || details?.employee_name}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Employee ID"
                value={details?.employee_details?.employee_id || details?.employee}
                fontMonospace
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Designation"
                value={details?.employee_details?.designation}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Department"
                value={details?.employee_details?.department}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Company"
                value={details?.employee_details?.company_name}
                xl={12} lg={12} md={12} sm={12}
              />
            </DetailsCard>
          </Col>

          {/* Advance Details */}
          <Col md={6}>
            <DetailsCard title="Advance Details">
              <DetailsField
                label="Advance Amount"
                value={formatCurrency(details?.advance_amount)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Disbursed Amount"
                value={formatCurrency(details?.disbursed_total)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Advance Date"
                value={formatDate(details?.advance_date, '—')}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Total Recovered"
                value={formatCurrency(details?.total_recovered)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Remaining Balance"
                value={formatCurrency(details?.remaining_balance)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Status"
                xl={6} lg={6} md={12} sm={12}
              >
                <StatusBadge value={details?.status} />
              </DetailsField>
              {details?.emergency_source && (
                <DetailsField
                  label="Raised For"
                  xl={12} lg={12} md={12} sm={12}
                >
                  <Link href={`/salary/emergency-advance-payouts/${details.emergency_source.id}`}>
                    Emergency request #{details.emergency_source.id}
                  </Link>
                  <span className="text-muted ms-1">
                    ({details.emergency_source.pay_period_name}, {formatCurrency(details.emergency_source.amount)})
                  </span>
                </DetailsField>
              )}
            </DetailsCard>
          </Col>
        </Row>

        {/* Creator Information */}
        {details?.created_by_info && Object.keys(details.created_by_info).length > 0 && (
          <Row className="g-3 mt-1">
            <Col md={12}>
              <DetailsCard title="Creator Information">
                <DetailsField
                  label="Name"
                  value={details.created_by_info.employee_full_name}
                  xl={3} lg={3} md={6} sm={12}
                />
                <DetailsField
                  label="Employee ID"
                  value={details.created_by_info.employee_id}
                  fontMonospace
                  xl={3} lg={3} md={6} sm={12}
                />
                <DetailsField
                  label="Designation"
                  value={details.created_by_info.employee_designation}
                  xl={3} lg={3} md={6} sm={12}
                />
                <DetailsField
                  label="Department"
                  value={details.created_by_info.employee_department}
                  xl={3} lg={3} md={6} sm={12}
                />
              </DetailsCard>
            </Col>
          </Row>
        )}

        <Row className="g-3 mt-1">
          {/* Recovery Breakdown */}
          <Col md={12}>
            <DetailsCard title="Recovery Information">
              <DetailsField
                label="Recovery Start Period"
                value={details?.recovery_period_name}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Recovery Plan"
                value={details ? (isSinglePeriod(details)
                  ? 'Repaid in full from one salary'
                  : recoveryPlanLabel(details)) : '—'}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label={isSinglePeriod(details) ? 'Recovered From Salary' : 'Installment Amount'}
                value={formatCurrency(details?.installment_amount)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label={isSinglePeriod(details) ? 'Recovery Status' : 'Recovered Installments'}
                value={!details ? '—' : details.status === 'CONVERTED'
                  ? `Paid as salary${details.converted_amount ? ` (${formatCurrency(details.converted_amount)})` : ''} — nothing to recover`
                  : isSinglePeriod(details)
                  ? (parseFloat(details.remaining_balance) > 0 ? 'Awaiting payroll' : 'Recovered')
                  : `${Math.round((parseFloat(details.total_recovered) || 0) / (parseFloat(details.installment_amount) || 1))} / ${details.recovery_installments}`}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Recovery Progress"
                xl={12} lg={12} md={12} sm={12}
              >
                <div className="d-flex justify-content-between mb-2 fs-13">
                  <span>Progress</span>
                  <span className="fw-bold">{progress.toFixed(1)}%</span>
                </div>
                <ProgressBar
                  now={progress}
                  style={{ height: '8px' }}
                  variant={details?.remaining_balance === '0.00' || details?.status === 'RECOVERED' ? 'success' : 'info'}
                />
              </DetailsField>
            </DetailsCard>
          </Col>

          {/* Reason and Remarks */}
          {(details?.reason || details?.remarks) && (
            <Col md={12}>
              <DetailsCard title="Additional Information">
                {details?.reason && (
                  <DetailsField
                    label="Reason for Advance"
                    xl={12} lg={12} md={12} sm={12}
                  >
                    <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                      {details?.reason || '—'}
                    </p>
                  </DetailsField>
                )}
                {details?.remarks && (
                  <DetailsField
                    label="Remarks"
                    xl={12} lg={12} md={12} sm={12}
                  >
                    <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                      {details?.remarks || '—'}
                    </p>
                  </DetailsField>
                )}
              </DetailsCard>
            </Col>
          )}



          {/* Employee Advance Statistics Tabs */}
          <Col md={12} className="mt-3">
            <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
              <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
              <CardBody className="p-3">
                {activeTab === 'current' ? (
                  <RecoveryScheduleTab
                    advance={currentAdvance}
                    breakdown={periodBreakdown}
                    loading={statsLoading}
                    companyId={companyId}
                  />
                ) : (
                  <EmployeeAdvanceHistoryTab
                    advances={otherAdvances}
                    summary={lifetimeSummary}
                    companyId={companyId}
                    loading={statsLoading}
                  />
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* Where the money went, and the ledger entry it produced. Says so explicitly when
            nothing has been disbursed yet — approval is not payment. */}
        <Row className="g-3 mt-1">
          <Col md={12}>
            <DisbursementVouchersCard
              data={disbursements}
              companyId={companyId}
              loading={disbursementsLoading}
              title="Disbursement & Ledger Voucher"
              onVoid={handleVoidDisbursement}
              voiding={voiding}
              canVoid={can.disburse}
            />
          </Col>
        </Row>

        {/* Modal wrappers */}
        <EditSalaryAdvanceModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          companies={companies}
          preselectedCompany={companyId || details?.employee_details?.company_id || details?.company_id || details?.company}
          submitting={updating}
          formErrors={formErrors}
          record={details}
        />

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
            companyId={companyId}
            settings={convertSettings}
            advices={convertAdvices}
          />
        )}

        <DisburseModal
          show={markAsPaidModal.open}
          onHide={markAsPaidModal.hide}
          onConfirm={(payload) => handleConfirmMarkAsPaid(requestId, payload)}
          submitting={markPaidLoading}
          title="Disburse Salary Advance"
          defaultMethod="CASH"
          chooseChequePage
          recoveryNote="Payroll recovers what has been disbursed so far, from the recovery period on"
          companyId={companyId}
          sources={advancePaymentSources}
          subject={{
            outstanding: disbursements?.outstanding_to_disburse ?? details?.advance_amount,
            employeeName: details?.employee_details?.employee_full_name || details?.employee_name,
            employeeId: details?.employee_details?.employee_id || details?.employee,
          }}
        />
      </>
    </PageAccessGuard>
  );
};

export default SalaryAdvanceDetailsPage;
