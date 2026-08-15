'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useTabState from '@/hooks/useTabState'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatCurrency } from '@/utils/numberFormatter'

import { employeeSalaryAdvanceRequestApi } from '../../employees/employee-salary-advance-request/utils/employeeSalaryAdvanceRequestApi'
import CreateAdvanceRequestModal from '../../employees/employee-salary-advance-request/modals/CreateAdvanceRequestModal'
import EditAdvanceRequestModal from '../../employees/employee-salary-advance-request/modals/EditAdvanceRequestModal'
import RecoveryScheduleTab from '../salary-advance-management/components/RecoveryScheduleTab'
import EmployeeAdvanceHistoryTab from '../salary-advance-management/components/EmployeeAdvanceHistoryTab'

import PortfolioKpiTile from '../../loan/my-loans/components/PortfolioKpiTile'
import PendingRequestsTab from '../../loan/my-loans/components/PendingRequestsTab'
import ActiveLoanSelector from '../../loan/my-loans/components/ActiveLoanSelector'

const FEATURE_NAME = 'my-advances'

/**
 * My Advances — the advance module's self-service portal.
 *
 * The loan module's My Loans page in advance vocabulary, sharing its tiles,
 * pending-request table and record selector outright rather than growing a
 * second copy of each. Everything comes from one call
 * (`salary-advances/employee/my-portfolio/`), and applying goes through the
 * same CreateAdvanceRequestModal and `salary-advances/employee/create/`
 * endpoint the request page uses.
 */
const MyAdvancesPage = () => {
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
  const [selectedAdvanceId, setSelectedAdvanceId] = useState(null)
  const [activeTab, setActiveTab] = useTabState('tab', 'active')

  const createModal = useModal()
  const editModal = useModal()

  const loadPortfolio = useCallback(async () => {
    setLoading(true)
    try {
      setPortfolio(await employeeSalaryAdvanceRequestApi.getPortfolio())
    } catch (err) {
      showToast(err.message || 'Failed to load your salary advances.', 'danger')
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
  const companyId = portfolio?.employee?.company_id || ''

  const selectedAdvance = useMemo(
    () => active.find((advance) => advance.id === selectedAdvanceId) || active[0] || null,
    [active, selectedAdvanceId],
  )

  const handleCreate = async (formData) => {
    setSubmitting(true)
    setFormErrors({})
    try {
      await employeeSalaryAdvanceRequestApi.create(formData)
      showToast('Advance request created. Submit it when you are ready for approval.', 'success')
      createModal.hide()
      setActiveTab('pending')
      await loadPortfolio()
    } catch (err) {
      showToast(err.message || 'Failed to create the advance request.', 'danger')
      try {
        const parsed = JSON.parse(err.message)
        if (parsed && typeof parsed === 'object') setFormErrors(parsed)
      } catch (e) { /* the message was not a field-error payload */ }
    } finally {
      setSubmitting(false)
    }
  }

  // The portfolio rows are a summary shape, so the full record is fetched
  // before the edit form opens — see the same note on the My Loans page.
  const handleEditOpen = async (row) => {
    setBusyId(row.id)
    try {
      setEditRecord(await employeeSalaryAdvanceRequestApi.getById(row.id))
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
      await employeeSalaryAdvanceRequestApi.update(editRecord.id, formData)
      showToast('Advance request updated.', 'success')
      editModal.hide()
      setEditRecord(null)
      await loadPortfolio()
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

  const handleSubmitForApproval = async (row) => {
    setBusyId(row.id)
    try {
      await employeeSalaryAdvanceRequestApi.submit(row.id)
      showToast('Request submitted for approval.', 'success')
      await loadPortfolio()
    } catch (err) {
      showToast(err.message || 'Failed to submit the request.', 'danger')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (row) => {
    setBusyId(row.id)
    try {
      await employeeSalaryAdvanceRequestApi.delete(row.id)
      showToast('Request deleted.', 'success')
      await loadPortfolio()
    } catch (err) {
      showToast(err.message || 'Failed to delete the request.', 'danger')
    } finally {
      setBusyId(null)
    }
  }

  const TABS = [
    { eventKey: 'active', label: 'My Active Advances', icon: 'solar:wallet-money-broken', badge: active.length },
    { eventKey: 'pending', label: 'Awaiting Approval', icon: 'solar:clock-circle-broken', badge: pending.length },
    { eventKey: 'history', label: 'History', icon: 'solar:history-broken', badge: history.length },
  ]

  if (permissionsLoading) {
    return (
      <LoadingComponent subName="Salary Advance" title="My Advances" message="Checking Permissions..." />
    )
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <>
        <PageTitle title="My Advances" />

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h4 className="mb-0 fw-bold">My Salary Advances</h4>
            <small className="text-muted">
              {portfolio?.employee?.employee_full_name
                ? `${portfolio.employee.employee_full_name} · ${portfolio.employee.employee_id}`
                : 'Your advances, recoveries and applications'}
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
              Apply for an Advance
            </AppButton>
          )}
        </div>

        <Row className="g-2 mb-3">
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Total Outstanding"
              value={formatCurrency(summary?.total_outstanding)}
              icon="solar:wallet-money-broken"
              variant={parseFloat(summary?.total_outstanding) > 0 ? 'danger' : 'success'}
              sub={active.length ? `${active.length} open advance${active.length > 1 ? 's' : ''}` : 'nothing outstanding'}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Next Recovery"
              value={formatCurrency(nextDeduction?.total_due)}
              icon="solar:calendar-mark-broken"
              variant="info"
              sub={nextDeduction?.pay_period_name || 'no pay period scheduled'}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Total Advanced"
              value={formatCurrency(summary?.total_taken)}
              icon="solar:card-send-broken"
              variant="primary"
              sub={`${summary?.advance_count ?? 0} advance${(summary?.advance_count ?? 0) === 1 ? '' : 's'} to date`}
            />
          </Col>
          <Col xs={6} lg={3}>
            <PortfolioKpiTile
              label="Total Recovered"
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
                  <div className="spinner-border spinner-border-sm me-2" /> Loading your advances…
                </div>
              ) : selectedAdvance ? (
                <>
                  <ActiveLoanSelector
                    items={active}
                    selectedId={selectedAdvance.id}
                    onSelect={setSelectedAdvanceId}
                  />
                  <RecoveryScheduleTab
                    // `total_recovered` is what the schedule reads; the
                    // portfolio row calls the same figure `recovered_amount`.
                    advance={{ ...selectedAdvance, total_recovered: selectedAdvance.recovered_amount }}
                    breakdown={selectedAdvance.period_breakdown || []}
                  />
                </>
              ) : (
                <div className="text-center py-5 text-muted fs-13">
                  <IconifyIcon
                    icon="solar:check-circle-broken"
                    className="fs-32 text-success d-block mx-auto mb-2"
                  />
                  You have no active advances. Nothing is being recovered from your salary.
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
                canUpdate={can.update}
                canSubmit={can.submit}
                canDelete={can.delete}
              />
            )}

            {activeTab === 'history' && (
              <EmployeeAdvanceHistoryTab
                advances={history}
                summary={summary}
                loading={loading}
                title="My Advance History"
                caption="Advances that are recovered, rejected or cancelled"
                emptyMessage="No closed advances yet."
                // Rows are not links here: the advance details page belongs to
                // salary-advance-management, which an employee does not hold.
                onRowClick={() => {}}
              />
            )}
          </CardBody>
        </Card>

        <CreateAdvanceRequestModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          preselectedCompany={companyId}
          submitting={submitting}
          formErrors={formErrors}
        />

        <EditAdvanceRequestModal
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
      </>
    </PageAccessGuard>
  )
}

export default MyAdvancesPage
