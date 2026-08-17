'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, ProgressBar, Row } from 'react-bootstrap'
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
import useModulePermissions from '@/hooks/useModulePermissions'
import useActionConfirm from '@/hooks/useActionConfirm'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'

import { employeeSalaryAdvanceRequestApi } from '../../../employees/employee-salary-advance-request/utils/employeeSalaryAdvanceRequestApi'
import EditAdvanceRequestModal from '../../../employees/employee-salary-advance-request/modals/EditAdvanceRequestModal'
import RecoveryScheduleTab from '../../salary-advance-management/components/RecoveryScheduleTab'
import PortfolioKpiTile from '../../../loan/my-loans/components/PortfolioKpiTile'

const FEATURE_NAME = 'my-advances'
const LIST_URL = '/salary/my-advances'

/**
 * My Advance details — the My Loan details page in advance vocabulary.
 *
 * Same shape, same two-call load, and the same reason for existing: an applicant
 * could see an advance sitting at PENDING with no way to find out who still had
 * to sign it. See the loan page for why the schedule comes from the portfolio
 * endpoint rather than from `details`.
 */
const MyAdvanceDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const advanceId = params?.id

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

  const editModal = useModal()
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const loadDetails = useCallback(async () => {
    if (!advanceId) return
    setPageLoading(true)
    try {
      setDetails(await employeeSalaryAdvanceRequestApi.getById(advanceId))
    } catch (err) {
      showToast(err.message || 'Failed to load your salary advance.', 'danger')
      setDetails(null)
    } finally {
      setPageLoading(false)
    }
  }, [advanceId])

  const loadPortfolio = useCallback(async () => {
    setScheduleLoading(true)
    try {
      setPortfolio(await employeeSalaryAdvanceRequestApi.getPortfolio())
    } catch {
      // Costs the schedule tab only — the terms and the approval chain come
      // from `details`.
      setPortfolio(null)
    } finally {
      setScheduleLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDetails()
    loadPortfolio()
  }, [loadDetails, loadPortfolio])

  const portfolioEntry = useMemo(() => {
    if (!portfolio || !advanceId) return null
    const all = [
      ...(portfolio.active || []),
      ...(portfolio.pending || []),
      ...(portfolio.history || []),
    ]
    return all.find((row) => String(row.id) === String(advanceId)) || null
  }, [portfolio, advanceId])

  // EditAdvanceRequestModal calls back as (recordId, payload) — not (payload) —
  // so the signature has to match or the id lands in the request body.
  const handleUpdate = async (recordId, payload) => {
    setSubmitting(true)
    setFormErrors({})
    try {
      await employeeSalaryAdvanceRequestApi.update(recordId || advanceId, payload)
      showToast('Advance request updated.', 'success')
      editModal.hide()
      await Promise.all([loadDetails(), loadPortfolio()])
    } catch (err) {
      showToast(err.message || 'Failed to update the advance request.', 'danger')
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
      message: `Send this ${formatCurrency(details?.advance_amount)} advance request to your approvers? `
        + 'Once submitted you can no longer edit or withdraw it yourself.',
      onConfirm: async () => {
        setBusy(true)
        try {
          await employeeSalaryAdvanceRequestApi.submit(advanceId)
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
        subName="Salary Advance"
        title="My Advance"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const taken = parseFloat(details?.advance_amount) || 0
  const recovered = parseFloat(details?.total_recovered) || 0
  const progress = taken > 0 ? (recovered / taken) * 100 : 0

  // `total_recovered` is what the schedule reads; the portfolio row calls the
  // same figure `recovered_amount`.
  const scheduleAdvance = portfolioEntry
    ? { ...portfolioEntry, total_recovered: portfolioEntry.recovered_amount }
    : details

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <>
        <PageTitle title="My Advance" />

        <DetailsPageHeader
          record={{ ...details, id: details?.id }}
          title={details?.purpose_display || 'My Salary Advance'}
          can={can}
          api={employeeSalaryAdvanceRequestApi}
          modelName="Advance Request"
          setIsEditing={editModal.show}
          fallbackUrl={LIST_URL}
          onDeleteSuccess={handleDeleteSuccess}
          canUpdate={can.update && details?.can_edit}
          canDelete={can.delete && details?.can_delete}
          deleteMessage="Are you sure you want to delete this advance request? This cannot be undone."
          // No audit trail here: the model-history endpoints sit behind
          // salary-advance-management, which an employee does not hold.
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
                basePath="/api/service_payroll/salary-advances/employee"
                recordId={details?.id}
              />
            </>
          )}
          subTitle={details ? `Applied ${formatDate(details.advance_date, '—')} | ${formatCurrency(details.advance_amount)}` : ''}
        />

        <Row className="g-2 mb-3">
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Advance Amount"
              value={formatCurrency(details?.advance_amount)}
              icon="solar:card-send-broken"
              variant="primary"
              sub={`${details?.recovery_installments || 0} installments`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Recovered"
              value={formatCurrency(details?.total_recovered)}
              icon="solar:card-recive-broken"
              variant="success"
              sub={`${progress.toFixed(1)}% recovered`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Outstanding"
              value={formatCurrency(details?.remaining_balance)}
              icon="solar:wallet-money-broken"
              variant={parseFloat(details?.remaining_balance) > 0 ? 'danger' : 'success'}
              sub={parseFloat(details?.remaining_balance) > 0 ? 'still to recover' : 'fully recovered'}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Per Period"
              value={formatCurrency(details?.installment_amount)}
              icon="solar:calendar-mark-broken"
              variant="info"
              sub={details?.recovery_period_name || 'no recovery period set'}
            />
          </Col>
        </Row>

        <Row className="g-3">
          <Col md={6}>
            <DetailsCard title="Advance Details">
              <DetailsField
                label="Advance Amount"
                value={formatCurrency(details?.advance_amount)}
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
              <DetailsField label="Status" xl={12} lg={12} md={12} sm={12}>
                <StatusBadge value={details?.status} />
              </DetailsField>
            </DetailsCard>
          </Col>

          {/* The question this page was built to answer: who still has to sign. */}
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
                    modelName="salaryadvance"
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
            <DetailsCard title="Recovery Information">
              <DetailsField
                label="Recovery Start Period"
                value={details?.recovery_period_name}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Total Installments"
                value={details?.recovery_installments}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Installment Amount"
                value={formatCurrency(details?.installment_amount)}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField
                label="Purpose"
                value={details?.purpose_display || details?.purpose}
                xl={3} lg={3} md={6} sm={12}
              />
              <DetailsField label="Recovery Progress" xl={12} lg={12} md={12} sm={12}>
                <div className="d-flex justify-content-between mb-2 fs-13">
                  <span>Progress</span>
                  <span className="fw-bold">{progress.toFixed(1)}%</span>
                </div>
                <ProgressBar
                  now={progress}
                  style={{ height: '8px' }}
                  variant={parseFloat(details?.remaining_balance) > 0 ? 'info' : 'success'}
                />
              </DetailsField>
            </DetailsCard>
          </Col>

          {(details?.reason || details?.remarks) && (
            <Col md={12}>
              <DetailsCard title="Additional Information">
                {details?.reason && (
                  <DetailsField label="Your Reason" xl={12} lg={12} md={12} sm={12}>
                    <p
                      className="fw-normal mb-0 p-2 rounded fs-13"
                      style={{ whiteSpace: 'pre-wrap', background: 'var(--bs-tertiary-bg)' }}>
                      {details.reason}
                    </p>
                  </DetailsField>
                )}
                {details?.remarks && (
                  <DetailsField label="Remarks" xl={12} lg={12} md={12} sm={12}>
                    <p
                      className="fw-normal mb-0 p-2 rounded fs-13"
                      style={{ whiteSpace: 'pre-wrap', background: 'var(--bs-tertiary-bg)' }}>
                      {details.remarks}
                    </p>
                  </DetailsField>
                )}
              </DetailsCard>
            </Col>
          )}
        </Row>

        <Col md={12} className="mt-3">
          <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
            <CardBody className="p-3">
              <RecoveryScheduleTab
                advance={scheduleAdvance}
                breakdown={portfolioEntry?.period_breakdown || []}
                loading={scheduleLoading}
              />
            </CardBody>
          </Card>
        </Col>

        <EditAdvanceRequestModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          record={details}
          preselectedCompany={portfolio?.employee?.company_id || ''}
          submitting={submitting}
          formErrors={formErrors}
        />

        <ActionConfirmModal {...confirmModalProps} />
      </>
    </PageAccessGuard>
  )
}

export default MyAdvanceDetailsPage
