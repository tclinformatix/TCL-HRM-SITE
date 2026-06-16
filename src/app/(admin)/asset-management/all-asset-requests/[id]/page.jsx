'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { allAssetRequestApi } from '../utils/allAssetRequestApi'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import AssetAssignModal from '../modals/AssetAssignModal'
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
  if (s === 'SUBMITTED') return 'info'
  if (s === 'DRAFT') return 'secondary'
  if (s === 'MODIFICATION_REQUESTED') return 'primary'
  return 'dark'
}

const AllAssetRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = params?.id
  const recordHistory = useModal()
  const assignModal = useModal()
  const deleteModal = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('all-asset-requests', ['view', 'assign', 'remove'])

  const can = useMemo(
    () => ({
      assign: hasPermission('assign'),
      removeAssignment: hasPermission('remove'),
    }),
    [hasPermission],
  )

  const [request, setRequest] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [assigning, setAssigning] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [assignError, setAssignError] = useTimedState('')
  const [error, setError] = useTimedState('')

  // Options for Assignment
  const [assetOptions, setAssetOptions] = useState([])
  const [locationOptions, setLocationOptions] = useState([])

  const loadRequest = useCallback(async () => {
    if (!requestId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await allAssetRequestApi.getDetails(requestId)
      setRequest(details)

      // Load Assignment Utils if it's approved and not assigned
      const companyId = details?.company_information?.company_pk || details?.company || searchParams.get('company')
      const categoryId = details?.sub_category?.category?.id || details?.category || details?.category_id
      const subCategoryId = details?.sub_category?.id
      if (companyId) {
        const utils = await allAssetRequestApi.getUtils(companyId, categoryId, subCategoryId)
        setAssetOptions(Array.isArray(utils?.assets) ? utils.assets : [])
        setLocationOptions(Array.isArray(utils?.locations) ? utils.locations : [])
      }
    } catch (err) {
      setError(err?.message || 'Failed to load asset request details.')
      showToast(err.message || 'Failed to load asset request details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [requestId, searchParams])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  useEffect(() => {
    const code = request?.request_code || (request?.id ? `#${request.id}` : '')
    const title = code ? `Request Details - ${code} - NEXORA` : 'Request Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [request?.id, request?.request_code])

  const handleAssign = async (data) => {
    setAssigning(true)
    setAssignError('')
    try {
      await allAssetRequestApi.assign(requestId, data)
      showToast('Asset assigned successfully.', 'success')
      assignModal.hide()
      await loadRequest()
    } catch (err) {
      setAssignError(err.message || 'Failed to assign asset.')
    } finally {
      setAssigning(false)
    }
  }

  const handleRemoveAssignment = async () => {
    if (!request?.can_remove_assignment) return

    setActionLoading(true)
    try {
      await allAssetRequestApi.remove(request.asset_assignment.assignment_id)
      showToast('Assignment removed successfully.', 'success')
      deleteModal.hide()
      await loadRequest()
    } catch (err) {
      showToast(err.message || 'Failed to remove assignment.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Request Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const canAssign = can.assign && (request?.asset_assignment?.status || '').toUpperCase() === 'WAITING FOR STOCK'

  return (
    <PageAccessGuard featureName="all-asset-requests" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Request Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton variant="outline-secondary" size="sm" onClick={() => router.push('/asset-management/all-asset-requests')}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </AppButton>
                <div>
                  <h5 className="mb-0">{request?.request_code || (request?.id ? `#${request.id}` : 'Asset Request')}</h5>
                  <Badge bg={getStatusBadgeVariant(request?.status)} className="mt-1">
                    {request?.status_display || toStatusLabel(request?.status)}
                  </Badge>
                </div>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {canAssign && request?.status === 'APPROVED' && (
                  <AppButton variant="primary" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={assignModal.show}>
                    <IconifyIcon icon="solar:user-plus-broken" className="me-1" />
                    Assign Asset
                  </AppButton>
                )}



                <AppButton variant="secondary" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={recordHistory.show}>
                  <IconifyIcon icon="solar:history-broken" className="me-1" />
                  History
                </AppButton>
              </div>
            </div>
          </Col>
        </Row>

        <Row className="g-3">
          <Col xl={8}>
            <Card className="h-100">
              <CardHeader className="py-2 border-bottom">
                <h6 className="mb-0">Request Information</h6>
              </CardHeader>
              <CardBody>
                <Row className="g-4">
                  <Col md={6}>
                    <label className="text-muted small mb-1">Company</label>
                    <p className="fw-medium mb-0">{toText(request?.company_information?.company_name)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Requester</label>
                    <div className="d-flex align-items-center">
                      <p className="fw-semibold mb-0 text-primary">{toText(request?.requester?.employee_name)}</p>
                      <small className="text-muted ms-2">({toText(request?.requester?.employee_id)})</small>
                    </div>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Request Type</label>
                    <p className="fw-medium mb-0">{toText(request?.request_type_display || toStatusLabel(request?.request_type))}</p>
                  </Col>
                  {request?.request_type === 'PROJECT' && (
                    <Col md={6}>
                      <label className="text-muted small mb-1">Project</label>
                      <p className="fw-medium mb-0">{toText(request?.project?.project_name || request?.project_name)}</p>
                    </Col>
                  )}
                  <Col md={6}>
                    <label className="text-muted small mb-1">Category</label>
                    <p className="fw-medium mb-0">{toText(request?.sub_category?.category?.name || request?.category_name)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Sub Category</label>
                    <p className="fw-medium mb-0">{toText(request?.sub_category?.name || request?.sub_category_name)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Quantity</label>
                    <p className="fw-medium mb-0">{toText(request?.quantity)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Required Date</label>
                    <p className="fw-medium mb-0">{formatDate(request?.required_date)}</p>
                  </Col>
                  <Col md={6}>
                    <label className="text-muted small mb-1">Duration Type</label>
                    <p className="fw-medium mb-0">{toText(request?.duration_type_display || toStatusLabel(request?.duration_type))}</p>
                  </Col>
                  {request?.duration_type === 'TEMPORARY' && (
                    <Col md={6}>
                      <label className="text-muted small mb-1">Duration (Months)</label>
                      <p className="fw-medium mb-0">{toText(request?.duration_months)}</p>
                    </Col>
                  )}
                  <Col md={12}>
                    <hr className="my-1 border-light" />
                  </Col>
                  <Col md={12}>
                    <label className="text-muted small mb-1">Description</label>
                    <p className="fw-medium mb-0 bg-light p-2 rounded" style={{ whiteSpace: 'pre-wrap' }}>{toText(request?.description)}</p>
                  </Col>
                  <Col md={12}>
                    <label className="text-muted small mb-1">Justification</label>
                    <p className="fw-medium mb-0 bg-light p-2 rounded" style={{ whiteSpace: 'pre-wrap' }}>{toText(request?.justification)}</p>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          <Col xl={4}>
            <div className="d-grid gap-3">
              <Card>
                <CardHeader className="py-2 border-bottom">
                  <h6 className="mb-0">Workflow Status</h6>
                </CardHeader>
                <CardBody className="p-0">
                  <Table borderless className="mb-0 sm-table">
                    <tbody>
                      <tr>
                        <td className="text-muted ps-3 py-2">Status</td>
                        <td className="text-end pe-3 py-2">
                          <Badge bg={getStatusBadgeVariant(request?.status)}>{request?.status_display || toStatusLabel(request?.status)}</Badge>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted ps-3 py-2">Assignment Status</td>
                        <td className="text-end pe-3 py-2">
                          <Badge bg={request?.asset_assignment ? 'success' : 'secondary'}>
                            {request?.asset_assignment?.status || 'Pending'}
                          </Badge>
                        </td>
                      </tr>
                      <tr>
                        <td className="text-muted ps-3 py-2">Requested At</td>
                        <td className="text-end pe-3 py-2">{formatDate(request?.created_at)}</td>
                      </tr>
                      {request?.submitted_at && (
                        <tr>
                          <td className="text-muted ps-3 py-2">Submitted At</td>
                          <td className="text-end pe-3 py-2">{formatDate(request?.submitted_at)}</td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>

              {request?.asset_assignment && request?.asset_assignment?.status === 'Assigned' && (
                <Card className="border-primary border-opacity-25">
                  <CardHeader className="py-2 bg-primary bg-opacity-10 d-flex align-items-center justify-content-between">
                    <h6 className="mb-0 text-primary">Assignment Details</h6>
                    {request?.can_remove_assignment && can.removeAssignment && (
                      <AppButton
                        variant="link"
                        size="sm"
                        className="p-0 text-danger text-decoration-none d-inline-flex align-items-center"
                        onClick={deleteModal.show}
                        disabled={actionLoading}>
                        {actionLoading ? (
                          <Spinner animation="border" size="sm" className="me-1" />
                        ) : (
                          <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                        )}
                        Remove
                      </AppButton>
                    )}
                  </CardHeader>
                  <CardBody>
                    <div className="d-flex flex-column gap-2">
                      <div>
                        <small className="text-muted d-block small">Assigned Asset</small>
                        <span
                          className="fw-semibold text-primary cursor-pointer hover-underline"
                          onClick={() => router.push(`/asset-management/asset/${request.asset_assignment.asset_id}`)}>
                          {request.asset_assignment.asset_name}
                        </span>
                      </div>
                      <div className="row g-2">
                        <div className="col-6">
                          <small className="text-muted d-block small">Category</small>
                          <span className="fw-medium">{request.asset_assignment.asset_category}</span>
                        </div>
                        <div className="col-6">
                          <small className="text-muted d-block small">Sub Category</small>
                          <span className="fw-medium">{request.asset_assignment.asset_sub_category}</span>
                        </div>
                      </div>
                      <div>
                        <small className="text-muted d-block small">Status</small>
                        <Badge bg="success" className="bg-opacity-10 text-success fw-normal">
                          {toText(request.asset_assignment.status)}
                        </Badge>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              )}
            </div>
          </Col>
        </Row>

        <div className="mt-4">
          <SignatoryCard
            signatory_details={request?.signatory_details}
            signatory_history={request?.signatory_history}
            objectId={request?.id}
            modelName="assetrequest"
            status={request?.status}
            onActionSuccess={loadRequest}
          />
        </div>

        <AssetAssignModal
          show={assignModal.open}
          onHide={assignModal.hide}
          onAssign={handleAssign}
          company={request?.company_information?.company_pk}
          assetOptions={assetOptions}
          locationOptions={locationOptions}
          submitting={assigning}
          error={assignError}
          requiredDate={request?.required_date}
        />

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => allAssetRequestApi.getHistory(requestId)}
          modelName={`Asset Request #${request?.request_code || request?.id || requestId}`}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          onConfirm={handleRemoveAssignment}
          submitting={actionLoading}
          title="Remove Assignment"
          message="Are you sure you want to remove this asset assignment?"
          itemName={request?.asset_assignment?.asset_name}
        />
      </>
    </PageAccessGuard>
  )
}

export default AllAssetRequestDetailsPage
