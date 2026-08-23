'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, ProgressBar, Card, CardBody } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import useTabState from '@/hooks/useTabState';
import CardTabs from '@/components/ui/CardTabs';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { loanApi } from '../utils/loanApi';
import { showToast } from '@/utils/toast';
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import StatusBadge from '@/components/ui/StatusBadge';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';
import { openPdfPreview } from '@/utils/openPdfPreview';

// Modals
import EditLoanModal from '../modals/EditLoanModal';
import RepaymentScheduleTab from '../components/RepaymentScheduleTab';
import EmployeeLoanHistoryTab from '../components/EmployeeLoanHistoryTab';
import AmortizationScheduleTab from '../components/AmortizationScheduleTab';
import DisbursementVouchersCard from '@/components/accounting/DisbursementVouchersCard';
import DisburseModal from '@/components/accounting/DisburseModal';
import AppButton from '@/components/ui/AppButton';

/**
 * The at-a-glance figure tiles above the detail cards. Local to this page
 * rather than shared: the dashboard kit's StatTile is a deep-link tile with
 * hover lift, which is wrong for a static summary of the record you are
 * already looking at.
 */
const LoanKpiTile = ({ label, value, icon, variant = 'primary', sub }) => (
  <div
    className="rounded-3 p-3 h-100 border"
    style={{
      background: 'var(--bs-tertiary-bg)',
      borderLeft: `3px solid var(--bs-${variant})`,
    }}>
    <div className="d-flex align-items-center justify-content-between gap-2">
      <span
        className="text-muted fs-11 fw-semibold text-uppercase text-truncate"
        style={{ letterSpacing: '0.05em' }}>
        {label}
      </span>
      {icon && <IconifyIcon icon={icon} className={`text-${variant} fs-18 flex-shrink-0`} />}
    </div>
    <h4 className={`mb-0 mt-1 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    {sub && <small className="text-muted d-block text-truncate">{sub}</small>}
  </div>
)

// The amortization tab is appended only when the loan actually has a schedule.
// With interest off — the default — no schedule is written at disbursement, so
// offering the tab would be offering an empty table on every loan in the system.
const BASE_SUB_TABS = [
  {
    eventKey: 'current',
    label: 'Repayment Schedule',
    icon: 'solar:calendar-broken'
  },
  {
    eventKey: 'past',
    label: 'Employee Loan History',
    icon: 'solar:history-broken'
  }
];

const AMORTIZATION_TAB = {
  eventKey: 'amortization',
  label: 'Amortization Schedule',
  icon: 'solar:chart-2-broken'
};

const LoanDetailsPage = () => {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = params?.id;
  const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('loan-management', [
    'view',
    'update',
    'delete',
    'audit-view',
    'submit',
    'export',
    'excel_export',
  ]);

  const [details, setDetails] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [formErrors, setFormErrors] = useState({});

  const [employeeStats, setEmployeeStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [activeTab, setActiveTab] = useTabState('tab', 'current');

  // What actually left the bank, and the ledger voucher it produced.
  const [disbursements, setDisbursements] = useState(null);
  const [disbursementsLoading, setDisbursementsLoading] = useState(false);

  // The principal/interest split behind each installment. Empty on every loan
  // whose company has never enabled interest.
  const [amortization, setAmortization] = useState(null);
  const [amortizationLoading, setAmortizationLoading] = useState(false);

  const editModal = useModal();
  const disburseModal = useModal();
  const [disbursing, setDisbursing] = useState(false);



  const loadStats = useCallback(async (loanId) => {
    if (!loanId) return;
    setStatsLoading(true);
    try {
      setEmployeeStats(await loanApi.getEmployeeStatistics(loanId));
    } catch (err) {
      // Surfaced rather than swallowed: this call drives the entire schedule and
      // history section, and a silent console warning is how it went unnoticed
      // that it had been 400-ing on every load for want of `loan_id`.
      showToast(err.message || 'Failed to load the repayment schedule.', 'danger');
      setEmployeeStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadRequest = useCallback(async () => {
    if (!requestId) return;

    setPageLoading(true);
    try {
      const data = await loanApi.getById(requestId);
      setDetails(data);
    } catch (err) {
      showToast(err.message || 'Failed to load loan details.', 'danger');
    } finally {
      setPageLoading(false);
    }
  }, [requestId]);

  const loadCompanies = useCallback(async () => {
    try {
      const res = await loanApi.getUtils({ static: 'true' });
      setCompanies(res.companies || []);
    } catch (e) {
      console.error('Failed to load companies in details page:', e);
    }
  }, []);

  const loadAmortization = useCallback(async () => {
    if (!requestId) return;
    setAmortizationLoading(true);
    try {
      setAmortization(await loanApi.getInstallmentSchedule(requestId));
    } catch {
      // Absent rather than broken: a loan with no schedule is the normal case,
      // and the tab is not offered at all when this comes back empty.
      setAmortization(null);
    } finally {
      setAmortizationLoading(false);
    }
  }, [requestId]);

  const loadDisbursements = useCallback(async () => {
    if (!requestId) return;
    setDisbursementsLoading(true);
    try {
      setDisbursements(await loanApi.getDisbursements(requestId));
    } catch {
      // A detail page should still render if the ledger is unreachable — the card simply
      // does not appear, and the disbursement action reports the real error when used.
      setDisbursements(null);
    } finally {
      setDisbursementsLoading(false);
    }
  }, [requestId]);

  // All of them fire together. The statistics call used to wait on `details`
  // purely to read the employee id off it, which stacked its latency on top of
  // the detail fetch; the endpoint now derives the employee from the loan.
  useEffect(() => {
    loadRequest();
    loadStats(requestId);
    loadCompanies();
    loadDisbursements();
    loadAmortization();
  }, [loadRequest, loadStats, requestId, loadCompanies, loadDisbursements, loadAmortization]);

  const handleUpdate = async (formData) => {
    setUpdating(true);
    setFormErrors({});
    try {
      await loanApi.update(requestId, formData);
      showToast('Loan updated successfully.', 'success');
      editModal.hide();
      await loadRequest();
    } catch (err) {
      showToast(err.message || 'Failed to update loan.', 'danger');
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

  // Pays the loan out and posts the ERP voucher. Until this runs the loan is not recovered
  // by payroll at all — approval authorises paying, it does not pay.
  const handleDisburse = async (payload) => {
    setDisbursing(true);
    try {
      const res = await loanApi.disburse(requestId, payload);
      showToast(
        res?.voucher_no
          ? `Loan disbursed. Voucher ${res.voucher_no} posted.`
          : 'Loan disbursed successfully.',
        'success',
      );
      disburseModal.hide();
      // Disbursement is when the amortization schedule is written, so it is
      // reloaded here rather than left until the next page visit.
      await Promise.all([
        loadRequest(), loadDisbursements(), loadStats(requestId), loadAmortization(),
      ]);
    } catch (err) {
      // ERP's message names the account to set or the employee needing a cost centre, and
      // the loan is untouched, so it is worth showing in full.
      showToast(err.message || 'Failed to disburse the loan.', 'danger');
    } finally {
      setDisbursing(false);
    }
  };

  // Opens the Loan Statement in its own tab rather than downloading a blob, so
  // the reader sees the document before deciding to save it — and the viewer's
  // Download button keeps the filename the backend chose.
  const handleDownloadStatement = useCallback(() => {
    if (!details?.id) return;
    try {
      openPdfPreview({ path: loanApi.statementPdfPath(details.id) });
    } catch (err) {
      showToast(err.message || 'Could not open the loan statement.', 'danger');
    }
  }, [details?.id]);

  const urlParams = new URLSearchParams();
  if (companyId) urlParams.set('company_id', String(companyId));
  const fallbackUrl = `/loan/loan-management${urlParams.toString() ? '?' + urlParams.toString() : ''}`;

  const handleDeleteSuccess = useCallback(() => {
    router.push(fallbackUrl);
  }, [fallbackUrl, router]);

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Payroll Services"
        title="Loan Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    );
  }

  const progress = details ? (((parseFloat(details.total_paid) || 0) / (parseFloat(details.loan_amount) || 1)) * 100) : 0;

  // The statistics endpoint is the authority for the schedule and the history;
  // `details` is only a fallback for the loan's own figures while stats load.
  const currentLoan = employeeStats?.current_loan || details;
  const periodBreakdown = employeeStats?.current_loan?.period_breakdown || [];
  const otherLoans = employeeStats?.other_loans || [];
  const lifetimeSummary = employeeStats?.summary;

  const hasAmortization = (amortization?.schedule?.length || 0) > 0;
  const subTabs = hasAmortization ? [...BASE_SUB_TABS, AMORTIZATION_TAB] : BASE_SUB_TABS;

  return (
    <PageAccessGuard featureName="loan-management" requiredAction="view">
      <>
        <PageTitle title="Loan Details" />

        <DetailsPageHeader
          record={{
            ...details,
            id: details?.id,
          }}
          title={details?.employee_details?.employee_full_name || details?.employee_name || 'Loan Request'}
          can={can}
          api={loanApi}
          modelName="Loan"
          setIsEditing={editModal.show}
          fallbackUrl={fallbackUrl}
          onDeleteSuccess={handleDeleteSuccess}
          onWorkflowSuccess={loadRequest}
          historyFetchData={() => loanApi.getHistory(requestId)}
          historyModelName={`Loan #${details?.id}`}
          canUpdate={can.update && details?.can_edit}
          canDelete={can.delete && details?.can_delete}
          exportLabel="Download Loan Statement"
          onExportPdf={handleDownloadStatement}
          // postActions, not extraActions: extraActions renders *before* the
          // shared action strip, which put the application download to the left
          // of Audit History. Here it lands last, as the rightmost button.
          postActions={(
            <>
              {/* Only for a loan that is approved and not yet fully paid out. A loan is
                  recovered from salary only once this has happened. */}
              {can.update && ['APPROVED', 'DISBURSED'].includes(details?.status)
                && parseFloat(disbursements?.outstanding_to_disburse ?? 0) > 0 && (
                <AppButton
                  variant="success"
                  size="sm"
                  icon="solar:card-send-broken"
                  onClick={disburseModal.show}>
                  Disburse
                </AppButton>
              )}
              <DownloadApplicationButton
                basePath="/api/service_payroll/loan"
                recordId={details?.id}
              />
            </>
          )}
          subTitle={details ? `Employee ID: ${details.employee_details?.employee_id || details?.employee} | Loan Amount: ${formatCurrency(details.loan_amount)}` : ''}
        />

        {/* At-a-glance figures. These are the questions someone opens a loan to
            answer, so they sit above the detail cards rather than below them. */}
        <Row className="g-2 mb-3">
          <Col xs={6} lg={3}>
            <LoanKpiTile
              label="Loan Amount"
              value={formatCurrency(details?.loan_amount)}
              icon="solar:card-send-broken"
              variant="primary"
              sub={`${details?.total_installments || 0} installments`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <LoanKpiTile
              label="Recovered"
              value={formatCurrency(details?.total_paid)}
              icon="solar:card-recive-broken"
              variant="success"
              sub={`${progress.toFixed(1)}% repaid`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <LoanKpiTile
              label="Outstanding"
              value={formatCurrency(details?.remaining_balance)}
              icon="solar:wallet-money-broken"
              variant={parseFloat(details?.remaining_balance) > 0 ? 'danger' : 'success'}
              sub={parseFloat(details?.remaining_balance) > 0 ? 'still to recover' : 'fully repaid'}
            />
          </Col>
          <Col xs={6} lg={3}>
            <LoanKpiTile
              label="Per Period"
              value={formatCurrency(details?.installment_amount)}
              icon="solar:calendar-mark-broken"
              variant="info"
              sub={details?.repayment_start_date
                ? `from ${formatDate(details.repayment_start_date, '—')}`
                : 'no start date set'}
            />
          </Col>
        </Row>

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

          {/* Loan Details */}
          <Col md={6}>
            <DetailsCard title="Loan Details">
              <DetailsField
                label="Loan Type"
                value={details?.loan_type_name}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Loan Date"
                value={formatDate(details?.loan_date, '—')}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Loan Amount"
                value={formatCurrency(details?.loan_amount)}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Interest Rate"
                value={details?.interest_rate !== undefined ? `${details.interest_rate}%` : '0%'}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Status"
                xl={12} lg={12} md={12} sm={12}
              >
                <StatusBadge value={details?.status} />
              </DetailsField>

              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={details?.signatory_details || {}}
                    signatory_history={details?.signatory_history || {}}
                    objectId={details?.id}
                    modelName="loan"
                    status={details?.status}
                    onActionSuccess={loadRequest}
                    isHrm={true}
                  />
                </div>
              </Col>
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
          {/* Repayment terms. The running totals deliberately are not repeated
              here — they are in the strip above and the schedule below. */}
          <Col md={12}>
            <DetailsCard title="Repayment Terms">
              <DetailsField
                label="Repayment Start Date"
                value={formatDate(details?.repayment_start_date, '—')}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Total Installments"
                value={details?.total_installments}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Installment Amount"
                value={formatCurrency(details?.installment_amount)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Interest Rate"
                value={details?.interest_rate !== undefined ? `${details.interest_rate}%` : '0%'}
                xl={3} lg={3} md={6} sm={12}
              />
            </DetailsCard>
          </Col>

          {/* What the loan is for. An approver judging a request needs the
              applicant's own words, not just the figures. */}
          {(details?.purpose_display || details?.purpose || details?.reason) && (
            <Col md={12}>
              <DetailsCard title="Purpose & Reason">
                {(details?.purpose_display || details?.purpose) && (
                  <DetailsField
                    label="Purpose"
                    value={details.purpose_display || details.purpose}
                    xl={3} lg={3} md={6} sm={12}
                  />
                )}
                {details?.reason && (
                  <DetailsField label="Applicant’s Reason" xl={12} lg={12} md={12} sm={12}>
                    <p
                      className="fw-normal mb-0 p-2 rounded fs-13"
                      style={{ whiteSpace: 'pre-wrap', background: 'var(--bs-tertiary-bg)' }}>
                      {details.reason}
                    </p>
                  </DetailsField>
                )}
              </DetailsCard>
            </Col>
          )}

          {/* Remarks */}
          {details?.remarks && (
            <Col md={12}>
              <DetailsCard title="Additional Remarks">
                <DetailsField
                  label="Remarks"
                  xl={12} lg={12} md={12} sm={12}
                >
                  <p
                    className="fw-normal mb-0 p-2 rounded fs-13"
                    style={{ whiteSpace: 'pre-wrap', background: 'var(--bs-tertiary-bg)' }}>
                    {details.remarks}
                  </p>
                </DetailsField>
              </DetailsCard>
            </Col>
          )}

        </Row>

        {/* Where the money went, and the ledger entry it produced. Renders nothing until
            the loan has actually been disbursed. */}
        <Row className="g-3 mt-1">
          <Col md={12}>
            <DisbursementVouchersCard
              data={disbursements}
              companyId={companyId}
              loading={disbursementsLoading}
              title="Disbursement & Ledger Voucher"
            />
          </Col>
        </Row>

        {/* Employee Loan Statistics Tabs */}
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

        {/* Modal wrappers */}
        <DisburseModal
          show={disburseModal.open}
          onHide={disburseModal.hide}
          onConfirm={handleDisburse}
          submitting={disbursing}
          title="Disburse Loan"
          companyId={companyId}
          fetchBankAccounts={loanApi.getErpBankAccounts}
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
          companies={companies}
          preselectedCompany={details?.company_id}
          submitting={updating}
          formErrors={formErrors}
          record={details}
        />
      </>
    </PageAccessGuard>
  );
};

export default LoanDetailsPage;
