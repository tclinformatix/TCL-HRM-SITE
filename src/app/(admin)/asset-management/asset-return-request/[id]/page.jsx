'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import { assetReturnRequestApi } from '../utils/assetReturnRequestApi'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { Form } from 'react-bootstrap'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const getStatusBadgeVariant = (status) => {
  const normalized = String(status || '').toUpperCase()
  if (normalized.includes('APPROVED')) return 'success'
  if (normalized.includes('PENDING')) return 'warning'
  if (normalized.includes('REJECT')) return 'danger'
  return 'secondary'
}

const buildEditForm = (detail) => ({
  assignment: detail?.assignment?.pk ?? '',
  reason: detail?.reason ?? '',
  condition: detail?.condition ?? '',
})

const AssetReturnRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const recordHistory = useModal()
  const requestId = params?.id

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-return-request', [
    'view',
    'update',
    'audit-view',
  ])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [pageLoading, setPageLoading] = useState(true)
  const [detail, setDetail] = useState(null)

  const [categories, setCategories] = useState([])
  const [assignments, setAssignments] = useState([])
  const [loadingAssignments, setLoadingAssignments] = useState(false)

  const [editMode, setEditMode] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useTimedState('')
  const [editForm, setEditForm] = useState(buildEditForm(null))
  const [selectedCategory, setSelectedCategory] = useState('')

  const categoryOptions = useOpt(categories, 'id', 'name')

  const filteredAssignmentOptions = useMemo(() => {
    return assignments.map((item) => ({
      value: String(item.pk),
      label: `${item.asset_name} (${item.asset_code}) - ${item.operator_information?.employee_full_name || ''}`,
    }))
  }, [assignments])

  const loadUtils = useCallback(async (companyId, categoryId = null) => {
    setLoadingAssignments(true)
    try {
      const data = await assetReturnRequestApi.getUtils(companyId, categoryId)
      setCategories(data.categories || [])
      setAssignments(data.assignments || [])
    } catch (err) {
      showToast('Failed to load options', 'danger')
    } finally {
      setLoadingAssignments(false)
    }
  }, [])

  const loadDetail = useCallback(async () => {
    if (!requestId) return

    setPageLoading(true)
    try {
      const data = await assetReturnRequestApi.getDetail(requestId)
      setDetail(data)
      setEditForm(buildEditForm(data))

      const companyId = searchParams.get('company')
      if (companyId) {
        await loadUtils(companyId)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load return request details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [requestId, searchParams, loadUtils])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleBack = useCallback(() => {
    const query = searchParams.toString()
    router.push(query ? `/asset-management/asset-return-request?${query}` : '/asset-management/asset-return-request')
  }, [router, searchParams])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditError('')
    setEditForm(buildEditForm(detail))
    setSelectedCategory('')
  }, [detail])

  const handleSaveEdit = useCallback(async () => {
    if (!requestId) return

    if (!String(editForm.assignment).trim()) {
      setEditError('Assignment is required.')
      return
    }
    if (!String(editForm.reason).trim()) {
      setEditError('Reason is required.')
      return
    }
    if (!String(editForm.condition).trim()) {
      setEditError('Condition is required.')
      return
    }

    const payload = {
      assignment: Number(editForm.assignment),
      reason: String(editForm.reason || '').trim(),
      condition: String(editForm.condition || '').trim(),
    }

    setSavingEdit(true)
    setEditError('')
    try {
      await assetReturnRequestApi.update(requestId, payload)
      await loadDetail()
      setEditMode(false)
      showToast('Return request updated successfully.', 'success')
    } catch (err) {
      setEditError(err.message || 'Failed to update return request.')
    } finally {
      setSavingEdit(false)
    }
  }, [requestId, editForm, loadDetail, setEditError])

  const handleCategoryChange = useCallback(
    async (categoryId) => {
      const companyId = searchParams.get('company')
      if (!companyId) return
      await loadUtils(companyId, categoryId)
    },
    [searchParams, loadUtils],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Return Request Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Return Request Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div className="d-flex align-items-center gap-2">
                <Button variant="outline-secondary" size="sm" onClick={handleBack}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
                <h5 className="mb-0">Return Request #{toText(detail?.pk)}</h5>
              </div>

              <div className="d-flex align-items-center gap-2">
                {can.update && !editMode && (
                  <Button variant="warning" size="sm" onClick={() => setEditMode(true)}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Edit
                  </Button>
                )}
                {can.update && editMode && (
                  <>
                    <Button variant="light" size="sm" onClick={handleCancelEdit} disabled={savingEdit}>
                      Cancel
                    </Button>
                    <Button variant="primary" size="sm" onClick={handleSaveEdit} disabled={savingEdit}>
                      {savingEdit ? (
                        <Spinner animation="border" size="sm" className="me-1" />
                      ) : (
                        <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                      )}
                      Save
                    </Button>
                  </>
                )}
                {can.auditView && (
                  <Button variant="secondary" size="sm" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    History
                  </Button>
                )}
              </div>
            </div>
          </Col>
        </Row>

        <Row className="g-3">
          <Col xl={12}>
            <Card>
              <CardHeader className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <h6 className="mb-0">Return Information</h6>
                <Badge
                  bg={getStatusBadgeVariant(detail?.status)}
                  className="bg-opacity-10"
                  style={{ color: 'inherit' }}>
                  {toText(detail?.status)}
                </Badge>
              </CardHeader>
              <CardBody>
                {editMode ? (
                  <>
                    {editError && (
                      <Alert variant="danger" className="mb-3">
                        {editError}
                      </Alert>
                    )}
                    <Row className="g-3">
                      <Col md={12}>
                        <h6 className="text-primary border-bottom pb-2 mb-3">Edit Return Details</h6>
                      </Col>
                      <Col md={6}>
                        <UniversalSearchableDropdown
                          label="Category (Filter)"
                          options={categoryOptions}
                          value={selectedCategory}
                          onChange={(e) => {
                            const val = e.target.value
                            setSelectedCategory(val)
                            setEditForm((prev) => ({ ...prev, assignment: '' }))
                            handleCategoryChange(val)
                          }}
                          placeholder="All Categories"
                          showIcon={false}
                          isClearable
                          disabled={savingEdit}
                        />
                      </Col>
                      <Col md={6}>
                        <UniversalSearchableDropdown
                          label="Assignment"
                          required
                          options={filteredAssignmentOptions}
                          value={editForm.assignment}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, assignment: e.target.value }))}
                          placeholder={loadingAssignments ? 'Loading assignments...' : 'Select assignment...'}
                          showIcon={false}
                          disabled={loadingAssignments || savingEdit}
                        />
                      </Col>
                      <Col md={12}>
                        <Form.Group>
                          <Form.Label>Reason for Return <span className="text-danger">*</span></Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            value={editForm.reason}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, reason: e.target.value }))}
                            disabled={savingEdit}
                            placeholder="Enter reason..."
                            required
                          />
                        </Form.Group>
                      </Col>
                      <Col md={12}>
                        <Form.Group>
                          <Form.Label>Asset Condition <span className="text-danger">*</span></Form.Label>
                          <Form.Control
                            type="text"
                            value={editForm.condition}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, condition: e.target.value }))}
                            disabled={savingEdit}
                            placeholder="Enter condition..."
                            required
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  </>
                ) : (
                  <Row className="g-3">
                  <Col md={12}>
                    <h6 className="text-primary border-bottom pb-2 mb-3">Asset & Assignment Details</h6>
                  </Col>
                  <Col md={4}>
                    <small className="text-muted d-block">Asset Name</small>
                    <div className="fw-medium">{toText(detail?.assignment?.asset_name)}</div>
                  </Col>
                  <Col md={4}>
                    <small className="text-muted d-block">Asset Code</small>
                    <div className="fw-medium">{toText(detail?.assignment?.asset_code)}</div>
                  </Col>
                  <Col md={4}>
                    <small className="text-muted d-block">Assignment Status</small>
                    <Badge
                      bg={getStatusBadgeVariant(detail?.assignment?.asset_assignment_status)}
                      className="bg-opacity-10 text-dark">
                      {toText(detail?.assignment?.asset_assignment_status)}
                    </Badge>
                  </Col>

                  <Col md={6}>
                    <small className="text-muted d-block">Assigned From</small>
                    <div className="fw-medium">{toText(detail?.assignment?.assigned_from)}</div>
                  </Col>
                  <Col md={6}>
                    <small className="text-muted d-block">Assigned To</small>
                    <div className="fw-medium">{toText(detail?.assignment?.assigned_to)}</div>
                  </Col>

                  <Col md={12} className="mt-4">
                    <h6 className="text-primary border-bottom pb-2 mb-3">Employee Information</h6>
                  </Col>
                  <Col md={6}>
                    <small className="text-muted d-block">Operator Name</small>
                    <div className="fw-medium">
                      {toText(detail?.assignment?.operator_information?.employee_full_name)}
                    </div>
                  </Col>
                  <Col md={6}>
                    <small className="text-muted d-block">Operator ID</small>
                    <div className="fw-medium">{toText(detail?.assignment?.operator_information?.employee_id)}</div>
                  </Col>

                  <Col md={6}>
                    <small className="text-muted d-block">Requester Name</small>
                    <div className="fw-medium">
                      {toText(detail?.assignment?.requester_information?.employee_full_name)}
                    </div>
                  </Col>
                  <Col md={6}>
                    <small className="text-muted d-block">Requester ID</small>
                    <div className="fw-medium">{toText(detail?.assignment?.requester_information?.employee_id)}</div>
                  </Col>

                  <Col md={12} className="mt-4">
                    <h6 className="text-primary border-bottom pb-2 mb-3">Return Request Details</h6>
                  </Col>
                  <Col md={12}>
                    <small className="text-muted d-block">Reason for Return</small>
                    <div className="fw-medium p-2 bg-light rounded">{toText(detail?.reason)}</div>
                  </Col>
                  <Col md={12}>
                    <small className="text-muted d-block">Asset Condition</small>
                    <div className="fw-medium">{toText(detail?.condition)}</div>
                  </Col>

                  {detail?.assignment?.notes && (
                    <Col md={12}>
                      <small className="text-muted d-block">Assignment Notes</small>
                      <div className="fw-medium text-muted small">{toText(detail?.assignment?.notes)}</div>
                    </Col>
                  )}
                  </Row>
                )}
              </CardBody>
            </Card>
          </Col>

          <Col xl={12}>
            <SignatoryCard
              signatory_details={detail?.signatory_details || {}}
              signatory_history={detail?.signatory_history || {}}
              objectId={requestId}
              modelName="AssetReturnRequest"
              status={detail?.status}
              onActionSuccess={loadDetail}
            />
          </Col>
        </Row>

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => assetReturnRequestApi.getHistory(requestId)}
          modelName="Asset Return Request"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetReturnRequestDetailsPage
