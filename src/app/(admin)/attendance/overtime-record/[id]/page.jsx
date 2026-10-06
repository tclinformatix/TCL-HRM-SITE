'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row, Modal, Form } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { useModal } from '@/hooks/useModalView'
import { formatCurrency } from '@/utils/numberFormatter'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'

import { overtimeRecordApi } from '../utils/overtimeRecordApi'
import CreateEditOvertimeRecordModal from '../modals/CreateEditOvertimeRecordModal'
import { guideAnchor } from '@/guidance/anchor'

const OvertimeRecordDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = params?.id

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions('overtime-record', [
    'view',
    'update',
    'delete',
    'audit-view',
    'approve',
  ])

  const [record, setRecord] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Approve/Reject Modal States
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [approvalType, setApprovalType] = useState('APPROVED') // 'APPROVED' or 'REJECTED'
  const [remarks, setRemarks] = useState('')

  const editModal = useModal()

  const loadRecord = useCallback(async () => {
    if (!requestId) return

    setPageLoading(true)
    try {
      const data = await overtimeRecordApi.getById(requestId)
      setRecord(data)
    } catch (err) {
      showToast(err.message || 'Failed to load overtime record details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [requestId])

  useEffect(() => {
    loadRecord()
  }, [loadRecord])

  const handleUpdate = async (formData) => {
    setUpdating(true)
    try {
      await overtimeRecordApi.update(requestId, formData)
      showToast('Overtime record updated successfully.', 'success')
      editModal.hide()
      await loadRecord()
    } catch (err) {
      showToast(err.message || 'Failed to update overtime record.', 'danger')
    } finally {
      setUpdating(false)
    }
  }

  const handleApproveRejectSubmit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (approvalType === 'REJECTED' && !remarks.trim()) {
      showToast('Remarks/Comment is mandatory for rejection.', 'danger')
      return
    }
    setActionLoading(true)
    try {
      await overtimeRecordApi.approveReject(requestId, approvalType, remarks)
      showToast(`Overtime record ${approvalType === 'APPROVED' ? 'approved' : 'rejected'} successfully.`, 'success')
      setShowApprovalModal(false)
      setRemarks('')
      await loadRecord()
    } catch (err) {
      showToast(err.message || `Failed to ${approvalType.toLowerCase()} overtime record.`, 'danger')
    } finally {
      setActionLoading(false)
    }
  }

  const openApprovalModal = (type) => {
    setApprovalType(type)
    setRemarks('')
    setShowApprovalModal(true)
  }

  const companyId = searchParams.get('company') || searchParams.get('company_id') || ''
  const urlParams = new URLSearchParams()
  if (companyId) urlParams.set('company', String(companyId))
  const fallbackUrl = `/attendance/overtime?tab=overtime-record${urlParams.toString() ? '&' + urlParams.toString() : ''}`

  const handleDeleteSuccess = useCallback(() => {
    router.push(fallbackUrl)
  }, [fallbackUrl, router])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Attendance"
        title="Overtime Record Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const extraActions = (
    <div className="d-flex flex-wrap gap-2">
      {record?.can_reject && can.approve && (
        <AppButton
          {...guideAnchor('overtime/detail.reject')}
          variant="danger"
          size="sm"
          onClick={() => openApprovalModal('REJECTED')}
          icon="solar:close-circle-broken"
        >
          Reject
        </AppButton>
      )}
      {record?.can_approve && can.approve && (
        <AppButton
          {...guideAnchor('overtime/detail.approve')}
          variant="success"
          size="sm"
          onClick={() => openApprovalModal('APPROVED')}
          icon="solar:check-circle-broken"
        >
          Approve
        </AppButton>
      )}
    </div>
  )

  return (
    <PageAccessGuard featureName="overtime-record" requiredAction="view">
      <>
        <PageTitle title="Overtime Record Details" />

        <DetailsPageHeader
          guideKey="overtime/detail"
          guideId="overtime/detail.header"
          record={record}
          title={record ? `${record.employee_name} - ${record.overtime_type_name}` : 'Overtime Record Details'}
          can={can}
          api={overtimeRecordApi}
          modelName="Overtime Record"
          setIsEditing={editModal.show}
          fallbackUrl={fallbackUrl}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => overtimeRecordApi.getHistory(requestId)}
          historyModelName={`Overtime Record #${record?.id}`}
          canUpdate={can.update && record?.can_update}
          canDelete={can.delete && record?.can_delete}
          extraActions={extraActions}
          subTitle={record ? `Employee ID: ${record.employee_id_display} | Hours Worked: ${record.hours_worked} hrs` : ''}
        />

        <Row className="g-3">
          {/* Employee Information */}
          <Col md={6} {...guideAnchor('overtime/detail.employee')}>
            <DetailsCard title="Employee Information">
              <DetailsField
                label="Employee Name"
                value={record?.employee_name}
                xl={12} lg={12} md={12} sm={12}
              />
              <DetailsField
                label="Employee ID"
                value={record?.employee_id_display || record?.employee}
                fontMonospace
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Status"
                xl={6} lg={6} md={12} sm={12}
              >
                <StatusBadge value={record?.status} />
              </DetailsField>
            </DetailsCard>
          </Col>

          {/* Overtime Details */}
          <Col md={6} {...guideAnchor('overtime/detail.overtime_details')}>
            <DetailsCard title="Overtime Details">
              <DetailsField
                label="Overtime Type"
                value={record?.overtime_type_name}
                xl={12} lg={12} md={12} sm={12}
              />
              <DetailsField
                label="Overtime Date"
                value={formatDate(record?.overtime_date, '—')}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Pay Period"
                value={record?.pay_period_name}
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Hours Worked"
                value={record?.hours_worked ? `${record.hours_worked} hrs` : '—'}
                fontMonospace
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Hourly Rate"
                value={formatCurrency(record?.hourly_rate)}
                fontMonospace
                xl={6} lg={6} md={12} sm={12}
              />
              <DetailsField
                label="Total Amount"
                value={formatCurrency(record?.total_amount)}
                fontMonospace
                xl={12} lg={12} md={12} sm={12}
                className="text-success fw-bold fs-15"
              />
            </DetailsCard>
          </Col>

          {/* Approval / Rejection Status Info */}
          {(record?.approved_by_name || record?.approved_at || record?.remarks) && (
            <Col md={12} {...guideAnchor('overtime/detail.action_log')}>
              <DetailsCard title="Action & Remarks Log">
                {record?.approved_by_name && (
                  <DetailsField
                    label="Action Done By"
                    value={record.approved_by_name}
                    xl={6} lg={6} md={12} sm={12}
                  />
                )}
                {record?.approved_at && (
                  <DetailsField
                    label="Action Done At"
                    value={formatDate(record.approved_at, '—')}
                    xl={6} lg={6} md={12} sm={12}
                  />
                )}
                {record?.remarks && (
                  <DetailsField
                    label="Remarks"
                    xl={12} lg={12} md={12} sm={12}
                  >
                    <p className="fw-medium mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                      {record.remarks}
                    </p>
                  </DetailsField>
                )}
              </DetailsCard>
            </Col>
          )}
        </Row>

        {/* Edit Modal */}
        {editModal.open && record && (
          <CreateEditOvertimeRecordModal
            show={editModal.open}
            onHide={editModal.hide}
            onSubmit={handleUpdate}
            record={record}
            companyId={companyId || record.employee_details?.company_id}
            submitting={updating}
          />
        )}

        {/* Approve/Reject Input Modal */}
        <Modal show={showApprovalModal} onHide={() => !actionLoading && setShowApprovalModal(false)} centered>
          <Form onSubmit={handleApproveRejectSubmit}>
            <Modal.Header closeButton={!actionLoading}>
              <Modal.Title className="fs-16 fw-bold">
                {approvalType === 'APPROVED' ? 'Approve Overtime Record' : 'Reject Overtime Record'}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <Form.Group controlId="remarks" {...guideAnchor('overtime/detail.approval.remarks')}>
                <Form.Label className="fs-13 text-dark fw-medium">
                  Remarks {approvalType === 'REJECTED' ? <span className="text-danger">*</span> : '(Optional)'}
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder={approvalType === 'REJECTED' ? 'Please provide rejection remarks...' : 'Provide decision comments...'}
                  disabled={actionLoading}
                  required={approvalType === 'REJECTED'}
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer className="py-2">
              <AppButton
                variant="outline-secondary"
                size="sm"
                onClick={() => setShowApprovalModal(false)}
                disabled={actionLoading}
              >
                Cancel
              </AppButton>
              <AppButton
                variant={approvalType === 'APPROVED' ? 'success' : 'danger'}
                size="sm"
                type="submit"
                loading={actionLoading}
                disabled={actionLoading || (approvalType === 'REJECTED' && !remarks.trim())}
              >
                Confirm
              </AppButton>
            </Modal.Footer>
          </Form>
        </Modal>
      </>
    </PageAccessGuard>
  )
}

export default OvertimeRecordDetailsPage
