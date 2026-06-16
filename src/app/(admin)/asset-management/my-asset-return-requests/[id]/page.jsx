'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-GB')
}

const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const getStatusBadgeVariant = (status) => {
  const s = String(status || '').toUpperCase()
  if (s === 'APPROVED') return 'success'
  if (s === 'REJECTED') return 'danger'
  if (s === 'PENDING') return 'warning'
  return 'dark'
}

const MyAssetReturnRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const requestId = params?.id
  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('my-asset-return-requests', ['view', 'update', 'delete'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      delete: hasPermission('delete'),
    }),
    [hasPermission],
  )

  const [request, setRequest] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useTimedState('')
  const [error, setError] = useTimedState('')
  const deleteModal = useModal()

  // Form State
  const [formData, setFormData] = useState({
    reason: '',
    condition: '',
  })

  const loadRequest = useCallback(async () => {
    if (!requestId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetReturnRequestApi.getDetails(requestId)
      setRequest(details)

      // Initialize Form
      setFormData({
        reason: details?.reason || '',
        condition: details?.condition || '',
      })
    } catch (err) {
      setError(err?.message || 'Failed to load asset return request details.')
      showToast(err.message || 'Failed to load asset return request details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [requestId])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  useEffect(() => {
    const code = request?.pk ? `#${request.pk}` : ''
    const title = code ? `Return Request Details - ${code} - NEXORA` : 'Return Request Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [request?.pk])

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleUpdate = async () => {
    setUpdating(true)
    try {
      const payload = {
        reason: formData.reason.trim(),
        condition: formData.condition.trim(),
      }

      await assetReturnRequestApi.update(requestId, payload)
      showToast('Asset return request updated successfully.', 'success')
      setEditMode(false)
      await loadRequest()
    } catch (err) {
      showToast(err.message || 'Failed to update asset return request.', 'danger')
    } finally {
      setUpdating(false)
    }
  }

  const handleDeleteConfirm = async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await assetReturnRequestApi.delete(requestId)
      showToast('Asset return request deleted successfully.', 'success')
      deleteModal.hide()
      router.push('/asset-management/my-asset-return-requests')
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset return request.')
      showToast(err.message || 'Failed to delete asset return request.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Return Request Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const canEdit = can.update && request?.can_edit

  return (
    <PageAccessGuard featureName="my-asset-return-requests" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Return Request Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton variant="outline-secondary" size="sm" onClick={() => router.push('/asset-management/my-asset-return-requests')}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <div>
                  <h5 className="mb-0">{request?.pk ? `#${request.pk}` : 'Asset Return Request'}</h5>
                  <Badge bg={getStatusBadgeVariant(request?.status)} className="mt-1">
                    {toStatusLabel(request?.status)}
                  </Badge>
                </div>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode && (
                  <>
                    {canEdit && (
                      <AppButton variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={() => setEditMode(true)}>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit Request
                      </AppButton>
                    )}
                    {can.delete && request?.status?.toUpperCase() === 'PENDING' && (
                      <AppButton variant="danger" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={deleteModal.show}>
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                        Delete Request
                      </AppButton>
                    )}
                    <AppButton variant="secondary" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={recordHistory.show}>
                      <IconifyIcon icon="solar:history-broken" className="me-1" />
                      History
                    </AppButton>
                  </>
                )}

                {editMode && (
                  <>
                    <AppButton variant="light" size="sm" onClick={() => setEditMode(false)} disabled={updating}>
                      Cancel
                    </AppButton>
                    <AppButton
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={handleUpdate}
                      disabled={updating}>
                      {updating ? (
                        <Spinner animation="border" size="sm" className="me-1" />
                      ) : (
                        <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                      )}
                      Save Changes
                    </AppButton>
                  </>
                )}
              </div>
            </div>
          </Col>
        </Row>

        <Row className="g-3">
          <Col xl={8}>
            <Card className="h-100">
              <CardHeader className="py-2">
                <h6 className="mb-0">Request Information</h6>
              </CardHeader>
              <CardBody>
                {editMode ? (
                  <Row className="g-3">
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Condition <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.condition}
                          onChange={(e) => handleFormChange('condition', e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={4}
                          value={formData.reason}
                          onChange={(e) => handleFormChange('reason', e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                ) : (
                  <Row className="g-3">
                    <Col md={6}>
                      <label className="text-muted small mb-1">Asset Name</label>
                      <p className="fw-medium mb-0 text-dark">{toText(request?.assignment?.asset_information?.asset_name || request?.asset_information?.asset_name)}</p>
                    </Col>
                    <Col md={6}>
                      <label className="text-muted small mb-1">Asset Code</label>
                      <p className="fw-medium mb-0 font-monospace">{toText(request?.assignment?.asset_information?.asset_code || request?.asset_information?.asset_code)}</p>
                    </Col>
                    <Col md={6}>
                      <label className="text-muted small mb-1">Assigned From</label>
                      <p className="fw-medium mb-0">{formatDate(request?.assignment?.assigned_from)}</p>
                    </Col>
                    <Col md={6}>
                      <label className="text-muted small mb-1">Assigned To</label>
                      <p className="fw-medium mb-0">{formatDate(request?.assignment?.assigned_to)}</p>
                    </Col>
                    <Col md={6}>
                      <label className="text-muted small mb-1">Requester</label>
                      <p className="fw-medium mb-0">{toText(request?.assignment?.requester_information?.employee_full_name)}</p>
                    </Col>
                    <Col md={6}>
                      <label className="text-muted small mb-1">Operator</label>
                      <p className="fw-medium mb-0">{toText(request?.assignment?.operator_information?.employee_full_name)}</p>
                    </Col>
                    <Col md={12}>
                      <hr className="my-2" />
                    </Col>
                    <Col md={12}>
                      <label className="text-muted small mb-1">Current Condition</label>
                      <p className="fw-medium mb-0">{toText(request?.condition)}</p>
                    </Col>
                    <Col md={12}>
                      <label className="text-muted small mb-1">Reason for Return</label>
                      <p className="fw-medium mb-0">{toText(request?.reason)}</p>
                    </Col>
                  </Row>
                )}
              </CardBody>
            </Card>
          </Col>

          <Col xl={4}>
            <div className="d-grid gap-3">
              <Card>
                <CardHeader className="py-2">
                  <h6 className="mb-0">Request Status</h6>
                </CardHeader>
                <CardBody className="p-0">
                  <Table borderless className="mb-0">
                    <tbody>
                      <tr>
                        <td className="text-muted ps-3 py-2">Status</td>
                        <td className="text-end pe-3 py-2">
                          <Badge bg={getStatusBadgeVariant(request?.status)}>{toStatusLabel(request?.status)}</Badge>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted ps-3 py-2">Created At</td>
                        <td className="text-end pe-3 py-2">{formatDate(request?.created_at)}</td>
                      </tr>
                      <tr>
                        <td className="text-muted ps-3 py-2">Last Updated</td>
                        <td className="text-end pe-3 py-2">{formatDate(request?.updated_at)}</td>
                      </tr>
                    </tbody>
                  </Table>
                </CardBody>
                <CardHeader className="py-2 border-top border-bottom-0">
                  <AppButton variant="link" size="sm" className="p-0 text-decoration-none" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    View History
                  </AppButton>
                </CardHeader>
              </Card>
            </div>
          </Col>
        </Row>

        {!editMode && (
          <div className="mt-4">
            <SignatoryCard
              signatory_details={request?.signatory_details}
              signatory_history={request?.signatory_history}
              objectId={request?.pk}
              modelName="assetreturnrequest"
              status={request?.status}
              onActionSuccess={loadRequest}
            />
          </div>
        )}

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => assetReturnRequestApi.getHistory(requestId)}
          modelName={`Asset Return Request #${request?.pk || requestId}`}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          onConfirm={handleDeleteConfirm}
          submitting={deleting}
          error={deleteError}
          title="Delete Asset Return Request"
          message={`Are you sure you want to delete asset return request #${request?.pk || requestId}?`}
        />
      </>
    </PageAccessGuard>
  )
}

export default MyAssetReturnRequestDetailsPage
