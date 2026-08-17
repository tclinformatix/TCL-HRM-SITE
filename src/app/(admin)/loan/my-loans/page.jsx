'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import useActionConfirm from '@/hooks/useActionConfirm'
import useTabState from '@/hooks/useTabState'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatCurrency } from '@/utils/numberFormatter'

import { employeeLoanApi } from '../../employees/employee-loan-request/utils/employeeLoanApi'
import CreateEmployeeLoanModal from '../../employees/employee-loan-request/modals/CreateEmployeeLoanModal'
import EditEmployeeLoanModal from '../../employees/employee-loan-request/modals/EditEmployeeLoanModal'
import RepaymentScheduleTab from '../loan-management/components/RepaymentScheduleTab'
import EmployeeLoanHistoryTab from '../loan-management/components/EmployeeLoanHistoryTab'

import PortfolioKpiTile from './components/PortfolioKpiTile'
import PendingRequestsTab from './components/PendingRequestsTab'
import ActiveLoanSelector from './components/ActiveLoanSelector'

const FEATURE_NAME = 'my-loans'

/**
 * My Loans — the borrower's own view of the loan module.
 *
 * The management pages answer "what is the state of this loan I picked". This
 * answers the questions the borrower actually has: what do I still owe, what
 * comes out of my next payslip, where has my application got to, and can I
 * apply for another. All of it from one call (`loan/employee/my-portfolio/`),
 * because a page that renders four spinners in sequence is the thing it is
 * replacing.
 *
 * Applying goes through the same CreateEmployeeLoanModal and the same
 * `loan/employee/create/` endpoint as the request page, so there is one create
 * path and one set of validations — including the loan type's amount and
 * installment ceilings — no matter which page the applicant came from.
 */
const MyLoansPage = () => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'submit',
  ])

  const [portfolio, setPortfolio] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [editRecord, setEditRecord] = useState(null)
  const [selectedLoanId, setSelectedLoanId] = useState(null)
  const [activeTab, setActiveTab] = useTabState('tab', 'active')

  const createModal = useModal()
  const editModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const openDetails = useCallback((id) => router.push(`/loan/my-loans/${id}`), [router])

  const loadPortfolio = useCallback(async () => {
    setLoading(true)
    try {
      setPortfolio(await employeeLoanApi.getPortfolio())
    } catch (err) {
      showToast(err.message || 'Failed to load your loans.', 'danger')
      setPortfolio(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPortfolio()
  }, [loadPortfolio])

  const active = portfolio?.active || []
  const pending = portfolio?.pending || []
  const history = portfolio?.history || []
  const summary = portfolio?.summary
  const nextDeduction = portfolio?.next_deduction
  // The modals' loan-type dropdown is company-scoped (MetadataBuilder.add_loan_type
  // requires company_id), and a borrower has exactly one company — their own —
  // so it comes from the portfolio rather than from a picker they cannot use.
  const companyId = portfolio?.employee?.company_id || ''

  // Falls back to the first open loan whenever the selection no longer exists —
  // after a settlement, say, or on the first render before anything is picked.
  const selectedLoan = useMemo(
    () => active.find((loan) => loan.id === selectedLoanId) || active[0] || null,
    [active, selectedLoanId],
  )

  const handleCreate = async (formData) => {
    setSubmitting(true)
    setFormErrors({})
    try {
      await employeeLoanApi.create(formData)
      showToast('Loan request created. Submit it when you are ready for approval.', 'success')
      createModal.hide()
      setActiveTab('pending')
      await loadPortfolio()
    } catch (err) {
      showToast(err.message || 'Failed to create the loan request.', 'danger')
      try {
        const parsed = JSON.parse(err.message)
        if (parsed && typeof parsed === 'object') setFormErrors(parsed)
      } catch (e) { /* the message was not a field-error payload */ }
    } finally {
      setSubmitting(false)
    }
  }

  // The portfolio rows are a summary shape — they carry no reason, purpose or
  // remarks — so the full record is fetched before the edit form opens.
  const handleEditOpen = async (row) => {
    setBusyId(row.id)
    try {
      setEditRecord(await employeeLoanApi.getById(row.id))
      setFormErrors({})
      editModal.show()
    } catch (err) {
      showToast(err.message || 'Failed to open the request.', 'danger')
    } finally {
      setBusyId(null)
    }
  }

  const handleUpdate = async (formData) => {
    if (!editRecord?.id) return
    setSubmitting(true)
    setFormErrors({})
    try {
      await employeeLoanApi.update(editRecord.id, formData)
      showToast('Loan request updated.', 'success')
      editModal.hide()
      setEditRecord(null)
      await loadPortfolio()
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

  // Submitting hands the request to an approver and takes it out of the
  // applicant's control, so it asks first.
  const handleSubmitForApproval = (row) => {
    triggerConfirm({
      actionName: 'Submit',
      variant: 'primary',
      message: `Send this ${formatCurrency(row.loan_amount)} loan request to your approvers? `
        + 'Once submitted you can no longer edit or withdraw it yourself.',
      onConfirm: async () => {
        setBusyId(row.id)
        try {
          await employeeLoanApi.submitApproval(row.id)
          showToast('Request submitted for approval.', 'success')
          await loadPortfolio()
        } catch (err) {
          showToast(err.message || 'Failed to submit the request.', 'danger')
        } finally {
          setBusyId(null)
        }
      },
    })
  }

  const handleDelete = (row) => {
    triggerConfirm({
      actionName: 'Delete',
      variant: 'danger',
      message: `Delete this ${formatCurrency(row.loan_amount)} loan request? This cannot be undone.`,
      onConfirm: async () => {
        setBusyId(row.id)
        try {
          await employeeLoanApi.delete(row.id)
          showToast('Request deleted.', 'success')
          await loadPortfolio()
        } catch (err) {
          showToast(err.message || 'Failed to delete the request.', 'danger')
        } finally {
          setBusyId(null)
        }
      },
    })
  }

  const TABS = [
    { eventKey: 'active', label: 'My Active Loans', icon: 'solar:wallet-money-broken', badge: active.length },
    { eventKey: 'pending', label: 'Awaiting Approval', icon: 'solar:clock-circle-broken', badge: pending.length },
    { eventKey: 'history', label: 'History', icon: 'solar:history-broken', badge: history.length },
  ]

  if (permissionsLoading) {
    return (
      <LoadingComponent subName="Loan" title="My Loans" message="Checking Permissions..." />
    )
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <>
        <PageTitle title="My Loans" />

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h4 className="mb-0 fw-bold">My Loans</h4>
            <small className="text-muted">
              {portfolio?.employee?.employee_full_name
                ? `${portfolio.employee.employee_full_name} · ${portfolio.employee.employee_id}`
                : 'Your loans, repayments and applications'}
            </small>
          </div>
          {can.create && (
            <AppButton
              variant="primary"
              icon="solar:add-circle-broken"
              onClick={() => {
                setFormErrors({})
                createModal.show()
              }}>
              Apply for a Loan
            </AppButton>
          )}
        </div>

        {/* The four figures a borrower opens this page to read. Next Deduction
            comes first among the actionable ones because it is the only one
            that is about to happen. */}
        <Row className="g-2 mb-3">
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Total Outstanding"
              value={formatCurrency(summary?.total_outstanding)}
              icon="solar:wallet-money-broken"
              variant={parseFloat(summary?.total_outstanding) > 0 ? 'danger' : 'success'}
              sub={active.length ? `${active.length} open loan${active.length > 1 ? 's' : ''}` : 'nothing outstanding'}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Next Deduction"
              value={formatCurrency(nextDeduction?.total_due)}
              icon="solar:calendar-mark-broken"
              variant="info"
              sub={nextDeduction?.pay_period_name || 'no pay period scheduled'}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Total Borrowed"
              value={formatCurrency(summary?.total_taken)}
              icon="solar:card-send-broken"
              variant="primary"
              sub={`${summary?.loan_count ?? 0} loan${(summary?.loan_count ?? 0) === 1 ? '' : 's'} to date`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Total Repaid"
              value={formatCurrency(summary?.total_recovered)}
              icon="solar:card-recive-broken"
              variant="success"
              sub={pending.length ? `${pending.length} awaiting approval` : 'nothing pending'}
            />
          </Col>
        </Row>

        <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
          <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />
          <CardBody className="p-3">
            {activeTab === 'active' && (
              loading ? (
                <div className="text-center py-5 text-muted">
                  <div className="spinner-border spinner-border-sm me-2" /> Loading your loans…
                </div>
              ) : selectedLoan ? (
                <>
                  <ActiveLoanSelector
                    items={active}
                    selectedId={selectedLoan.id}
                    onSelect={setSelectedLoanId}
                  />
                  <div className="d-flex justify-content-end mb-2">
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:eye-broken"
                      onClick={() => openDetails(selectedLoan.id)}>
                      View Loan Details
                    </AppButton>
                  </div>
                  <RepaymentScheduleTab
                    // `total_paid` is what the schedule reads; the portfolio row
                    // calls the same figure `recovered_amount`, matching the
                    // history tables it also feeds.
                    loan={{ ...selectedLoan, total_paid: selectedLoan.recovered_amount }}
                    breakdown={selectedLoan.period_breakdown || []}
                  />
                </>
              ) : (
                <div className="text-center py-5 text-muted fs-13">
                  <IconifyIcon
                    icon="solar:check-circle-broken"
                    className="fs-32 text-success d-block mx-auto mb-2"
                  />
                  You have no active loans. Nothing is being deducted from your salary.
                </div>
              )
            )}

            {activeTab === 'pending' && (
              <PendingRequestsTab
                rows={pending}
                loading={loading}
                busyId={busyId}
                onEdit={handleEditOpen}
                onSubmit={handleSubmitForApproval}
                onDelete={handleDelete}
                onView={(row) => openDetails(row.id)}
                canUpdate={can.update}
                canSubmit={can.submit}
                canDelete={can.delete}
              />
            )}

            {activeTab === 'history' && (
              <EmployeeLoanHistoryTab
                loans={history}
                summary={summary}
                loading={loading}
                title="My Loan History"
                caption="Loans that are settled, rejected or cancelled"
                emptyMessage="No closed loans yet."
                // Routed to the borrower's own details page rather than the
                // loan-management one, which they do not hold.
                onRowClick={openDetails}
              />
            )}
          </CardBody>
        </Card>

        {/* `companies` is deliberately not passed: the modals render a disabled
            company row only when given one, and there is nothing to choose here. */}
        <CreateEmployeeLoanModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          preselectedCompany={companyId}
          submitting={submitting}
          formErrors={formErrors}
        />

        <EditEmployeeLoanModal
          show={editModal.open}
          onHide={() => {
            editModal.hide()
            setEditRecord(null)
          }}
          onSubmit={handleUpdate}
          record={editRecord}
          preselectedCompany={companyId}
          submitting={submitting}
          formErrors={formErrors}
        />

        <ActionConfirmModal {...confirmModalProps} />
      </>
    </PageAccessGuard>
  )
}

export default MyLoansPage
