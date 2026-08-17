'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import AppButton from '@/components/ui/AppButton'
import StatusBadge from '@/components/ui/StatusBadge'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton'
import CardTabs from '@/components/ui/CardTabs'
import useModulePermissions from '@/hooks/useModulePermissions'
import useActionConfirm from '@/hooks/useActionConfirm'
import useTabState from '@/hooks/useTabState'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

import { employeeLoanApi } from '../../../employees/employee-loan-request/utils/employeeLoanApi'
import EditEmployeeLoanModal from '../../../employees/employee-loan-request/modals/EditEmployeeLoanModal'
import RepaymentScheduleTab from '../../loan-management/components/RepaymentScheduleTab'
import AmortizationScheduleTab from '../../loan-management/components/AmortizationScheduleTab'
import PortfolioKpiTile from '../components/PortfolioKpiTile'

const FEATURE_NAME = 'my-loans'
const LIST_URL = '/loan/my-loans'

const SCHEDULE_TAB = {
  eventKey: 'schedule',
  label: 'Repayment Schedule',
  icon: 'solar:calendar-broken',
}

// Offered only when the loan actually has an amortization schedule — with
// interest off, which is the default, no loan has one.
const AMORTIZATION_TAB = {
  eventKey: 'amortization',
  label: 'Interest Breakdown',
  icon: 'solar:chart-2-broken',
}

/**
 * My Loan details — the borrower's own view of one of their loans.
 *
 * The same record the Loan Management details page shows, minus everything that
 * belongs to whoever administers the loan rather than owes it: no disbursement
 * action, no ledger vouchers, no audit history, no employee-statistics call.
 * What it adds is the reason the page was asked for — the signatory chain, so an
 * applicant can see who still has to sign rather than watching a status sit at
 * PENDING with no explanation.
 *
 * Ownership is enforced server-side: `loan/employee/<id>/details/` 401s when the
 * loan is not the caller's, so the page reports that error rather than
 * re-implementing the rule.
 *
 * Two calls, in parallel. `details` carries the loan's own figures and the
 * signatory strip; the repayment schedule comes from the portfolio endpoint,
 * which is the only place `period_breakdown` is assembled — deliberately, so the
 * figures a borrower reads and the figures payroll deducts cannot drift apart.
 */
const MyLoanDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const loanId = params?.id

  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'update',
    'delete',
    'submit',
  ])

  const [details, setDetails] = useState(null)
  const [portfolio, setPortfolio] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [scheduleLoading, setScheduleLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [amortization, setAmortization] = useState(null)
  const [amortizationLoading, setAmortizationLoading] = useState(true)
  const [activeTab, setActiveTab] = useTabState('tab', 'schedule')

  const editModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const loadDetails = useCallback(async () => {
    if (!loanId) return
    setPageLoading(true)
    try {
      setDetails(await employeeLoanApi.getById(loanId))
    } catch (err) {
      showToast(err.message || 'Failed to load your loan.', 'danger')
      setDetails(null)
    } finally {
      setPageLoading(false)
    }
  }, [loanId])

  const loadPortfolio = useCallback(async () => {
    setScheduleLoading(true)
    try {
      setPortfolio(await employeeLoanApi.getPortfolio())
    } catch {
      // The page still reads without it — the terms and the approval chain come
      // from `details`. Only the schedule tab goes quiet.
      setPortfolio(null)
    } finally {
      setScheduleLoading(false)
    }
  }, [])

  const loadAmortization = useCallback(async () => {
    if (!loanId) return
    setAmortizationLoading(true)
    try {
      setAmortization(await employeeLoanApi.getInstallmentSchedule(loanId))
    } catch {
      // Absent rather than broken — a loan with no schedule is the normal case,
      // and the tab is not offered at all when this comes back empty.
      setAmortization(null)
    } finally {
      setAmortizationLoading(false)
    }
  }, [loanId])

  useEffect(() => {
    loadDetails()
    loadPortfolio()
    loadAmortization()
  }, [loadDetails, loadPortfolio, loadAmortization])

  // The portfolio row for this loan, wherever it sits. Settled and rejected
  // loans carry no breakdown, which is why the schedule can legitimately be
  // empty rather than missing.
  const portfolioEntry = useMemo(() => {
    if (!portfolio || !loanId) return null
    const all = [
      ...(portfolio.active || []),
      ...(portfolio.pending || []),
      ...(portfolio.history || []),
    ]
    return all.find((row) => String(row.id) === String(loanId)) || null
  }, [portfolio, loanId])

  const handleUpdate = async (formData) => {
    setSubmitting(true)
    setFormErrors({})
    try {
      await employeeLoanApi.update(loanId, formData)
      showToast('Loan request updated.', 'success')
      editModal.hide()
      await Promise.all([loadDetails(), loadPortfolio()])
    } catch (err) {
      showToast(err.message || 'Failed to update the loan request.', 'danger')
      try {
        const parsed = JSON.parse(err.message)
        if (parsed && typeof parsed === 'object') setFormErrors(parsed)
      } catch (e) { /* the message was not a field-error payload */ }
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmitForApproval = () => {
    triggerConfirm({
      actionName: 'Submit',
      variant: 'primary',
      message: `Send this ${formatCurrency(details?.loan_amount)} loan request to your approvers? `
        + 'Once submitted you can no longer edit or withdraw it yourself.',
      onConfirm: async () => {
        setBusy(true)
        try {
          await employeeLoanApi.submitApproval(loanId)
          showToast('Request submitted for approval.', 'success')
          await Promise.all([loadDetails(), loadPortfolio()])
        } catch (err) {
          showToast(err.message || 'Failed to submit the request.', 'danger')
        } finally {
          setBusy(false)
        }
      },
    })
  }

  const handleDeleteSuccess = useCallback(() => {
    router.push(LIST_URL)
  }, [router])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Loan"
        title="My Loan"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const taken = parseFloat(details?.loan_amount) || 0
  const paid = parseFloat(details?.total_paid) || 0
  const progress = taken > 0 ? (paid / taken) * 100 : 0

  // `total_paid` is what the schedule reads; the portfolio row calls the same
  // figure `recovered_amount`.
  const scheduleLoan = portfolioEntry
    ? { ...portfolioEntry, total_paid: portfolioEntry.recovered_amount }
    : details

  const hasAmortization = (amortization?.schedule?.length || 0) > 0
  const subTabs = hasAmortization ? [SCHEDULE_TAB, AMORTIZATION_TAB] : [SCHEDULE_TAB]

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <>
        <PageTitle title="My Loan" />

        <DetailsPageHeader
          record={{ ...details, id: details?.id }}
          title={details?.loan_type_name || 'My Loan'}
          can={can}
          api={employeeLoanApi}
          modelName="Loan Request"
          setIsEditing={editModal.show}
          fallbackUrl={LIST_URL}
          onDeleteSuccess={handleDeleteSuccess}
          canUpdate={can.update && details?.can_edit}
          canDelete={can.delete && details?.can_delete}
          deleteMessage="Are you sure you want to delete this loan request? This cannot be undone."
          // No audit trail here: the model-history endpoints sit behind
          // loan-management, which a borrower does not hold.
          showHistory={false}
          postActions={(
            <>
              {can.submit && details?.can_submit && (
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:plain-broken"
                  loading={busy}
                  disabled={busy}
                  onClick={handleSubmitForApproval}>
                  Submit for Approval
                </AppButton>
              )}
              <DownloadApplicationButton
                basePath="/api/service_payroll/loan/employee"
                recordId={details?.id}
              />
            </>
          )}
          subTitle={details ? `Applied ${formatDate(details.loan_date, '—')} | ${formatCurrency(details.loan_amount)}` : ''}
        />

        {/* The four figures a borrower opens their own loan to read. */}
        <Row className="g-2 mb-3">
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Loan Amount"
              value={formatCurrency(details?.loan_amount)}
              icon="solar:card-send-broken"
              variant="primary"
              sub={`${details?.total_installments || 0} installments`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Repaid"
              value={formatCurrency(details?.total_paid)}
              icon="solar:card-recive-broken"
              variant="success"
              sub={`${progress.toFixed(1)}% repaid`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Outstanding"
              value={formatCurrency(details?.remaining_balance)}
              icon="solar:wallet-money-broken"
              variant={parseFloat(details?.remaining_balance) > 0 ? 'danger' : 'success'}
              sub={parseFloat(details?.remaining_balance) > 0 ? 'still to repay' : 'fully repaid'}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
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
              <DetailsField label="Status" xl={12} lg={12} md={12} sm={12}>
                <StatusBadge value={details?.status} />
              </DetailsField>
            </DetailsCard>
          </Col>

          {/* The question this page was built to answer: who still has to sign.
              The record is serialized with all_false, so every layer is visible
              and no approval control is offered to the applicant. */}
          <Col md={6}>
            <DetailsCard title="Approval Status">
              <DetailsField label="Current Status" xl={6} lg={6} md={12} sm={12}>
                <StatusBadge value={details?.status} />
              </DetailsField>
              <DetailsField
                label="Approved By"
                value={details?.approved_by_name}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Approved At"
                value={formatDate(details?.approved_at, '—')}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Submitted"
                value={formatDate(details?.created_at, '—')}
                xl={6} lg={6} md={12} sm={12}
              />
              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={details?.signatory_details || {}}
                    signatory_history={details?.signatory_history || {}}
                    objectId={details?.id}
                    modelName="loan"
                    status={details?.status}
                    onActionSuccess={loadDetails}
                    isHrm={true}
                  />
                </div>
              </Col>
            </DetailsCard>
          </Col>
        </Row>

        <Row className="g-3 mt-1">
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
                  <DetailsField label="Your Reason" xl={12} lg={12} md={12} sm={12}>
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

          {details?.remarks && (
            <Col md={12}>
              <DetailsCard title="Additional Remarks">
                <DetailsField label="Remarks" xl={12} lg={12} md={12} sm={12}>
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

        <Col md={12} className="mt-3">
          <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
            <CardTabs tabs={subTabs} activeKey={activeTab} onSelect={setActiveTab} />
            <CardBody className="p-3">
              {activeTab === 'amortization' ? (
                <AmortizationScheduleTab data={amortization} loading={amortizationLoading} />
              ) : (
                <RepaymentScheduleTab
                  loan={scheduleLoan}
                  breakdown={portfolioEntry?.period_breakdown || []}
                  loading={scheduleLoading}
                />
              )}
            </CardBody>
          </Card>
        </Col>

        <EditEmployeeLoanModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          record={details}
          preselectedCompany={details?.company_id}
          submitting={submitting}
          formErrors={formErrors}
        />

        <ActionConfirmModal {...confirmModalProps} />
      </>
    </PageAccessGuard>
  )
}

export default MyLoanDetailsPage
