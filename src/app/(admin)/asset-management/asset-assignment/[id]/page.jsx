'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { assetAssignmentApi } from '../utils/assetAssignmentApi'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const toDateInputValue = (value) => {
  if (!value) return ''
  const raw = String(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  return raw.slice(0, 10)
}

const toNumberOrUndefined = (value) => {
  if (value === '' || value === null || value === undefined) return undefined
  const parsed = Number(value)
  return Number.isNaN(parsed) ? value : parsed
}

const getStatusBadgeVariant = (status) => {
  const normalized = String(status || '').toUpperCase()
  if (normalized.includes('ACTIVE') || normalized.includes('ASSIGNED')) return 'success'
  if (normalized.includes('PENDING')) return 'warning'
  if (normalized.includes('CANCEL') || normalized.includes('RETURN') || normalized.includes('REJECT')) return 'danger'
  return 'secondary'
}

const resolveAssignmentId = (item) => item?.pk ?? item?.id ?? item?.asset_assignment_id

const buildEditForm = (detail) => ({
  asset: detail?.asset ?? detail?.asset_id ?? detail?.asset_pk ?? '',
  assigned_from: toDateInputValue(detail?.assigned_from),
  assigned_to: toDateInputValue(detail?.assigned_to),
  location: detail?.location ?? detail?.location_id ?? '',
  project: detail?.project ?? detail?.project_code ?? '',
  operator: detail?.operator ?? detail?.operator_information?.employee_id ?? '',
  notes: detail?.notes ?? '',
  request: detail?.request ?? detail?.request_id ?? '',
  condition: detail?.condition ?? '',
})

const AssetAssignmentDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const recordHistory = useModal()
  const assignmentId = params?.id

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-assignment', ['view', 'update', 'audit-view', 'audit-view-model'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      auditView: hasPermission('audit-view') || hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [pageLoading, setPageLoading] = useState(true)
  const [detail, setDetail] = useState(null)
  const [companyId, setCompanyId] = useState(searchParams.get('company') || '')

  const [assets, setAssets] = useState([])
  const [locations, setLocations] = useState([])
  const [projects, setProjects] = useState([])
  const [approvedRequests, setApprovedRequests] = useState([])

  const [editMode, setEditMode] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [editForm, setEditForm] = useState(buildEditForm(null))

  const companyOptions = useOpt(
    companyId
      ? [
          {
            id: companyId,
            company_name: detail?.company_name || detail?.company_details?.company_name || detail?.company_details?.name || `Company #${companyId}`,
          },
        ]
      : [],
    'id',
    'company_name',
  )
  const assetOptions = useOpt(assets, 'asset_pk', (item) => `${item.asset_name} (${item.asset_code})`)
  const locationOptions = useOpt(locations, 'id', 'location_name')
  const projectOptions = useOpt(projects, 'project_code', 'project_name')
  const requestOptions = useOpt(approvedRequests, 'id', (item) => `#${item.id} - ${item.description || 'N/A'}`)

  const operatorDisplayOptions = useMemo(
    () =>
      approvedRequests
        .map((item) => ({
          value: item?.requester?.employee_id || '',
          label: item?.requester?.employee_name || '',
        }))
        .filter((item) => item.value),
    [approvedRequests],
  )

  const loadUtils = useCallback(async (nextCompanyId) => {
    if (!nextCompanyId) {
      setAssets([])
      setLocations([])
      setProjects([])
      setApprovedRequests([])
      return
    }

    try {
      const utils = await assetAssignmentApi.getUtils(nextCompanyId)
      setAssets(Array.isArray(utils?.assets) ? utils.assets : [])
      setLocations(Array.isArray(utils?.locations) ? utils.locations : [])
      setProjects(Array.isArray(utils?.projects) ? utils.projects : [])
      setApprovedRequests(Array.isArray(utils?.approved_asset_request) ? utils.approved_asset_request : [])
    } catch {
      setAssets([])
      setLocations([])
      setProjects([])
      setApprovedRequests([])
    }
  }, [])

  const loadDetail = useCallback(async () => {
    if (!assignmentId) return

    setPageLoading(true)
    setEditError('')

    try {
      const data = await assetAssignmentApi.getDetail(assignmentId)

      setDetail(data)
      setEditForm(buildEditForm(data))

      const resolvedCompanyId = String(searchParams.get('company') || data?.company || data?.company_id || data?.company_details?.id || '')
      setCompanyId(resolvedCompanyId)

      if (resolvedCompanyId) {
        await loadUtils(resolvedCompanyId)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load assignment details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [assignmentId, loadUtils, searchParams])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    if (!editForm.request) return
    const selectedRequest = approvedRequests.find((item) => String(item?.id || '') === String(editForm.request))
    const requesterEmployeeId = selectedRequest?.requester?.employee_id || ''
    if (!requesterEmployeeId) return

    setEditForm((prev) => {
      if (String(prev.operator || '') === String(requesterEmployeeId)) return prev
      return { ...prev, operator: requesterEmployeeId }
    })
  }, [editForm.request, approvedRequests])

  const handleBack = useCallback(() => {
    const query = searchParams.toString()
    router.push(query ? `/asset-management/asset-assignment?${query}` : '/asset-management/asset-assignment')
  }, [router, searchParams])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditError('')
    setEditForm(buildEditForm(detail))
  }, [detail])

  const handleSaveEdit = useCallback(async () => {
    if (!assignmentId) return

    if (!String(editForm.asset || '').trim()) {
      setEditError('Asset is required.')
      return
    }

    if (!String(editForm.request || '').trim()) {
      setEditError('Request is required.')
      return
    }

    if (!String(editForm.operator || '').trim()) {
      setEditError('Operator is required.')
      return
    }

    const payload = {
      asset: toNumberOrUndefined(editForm.asset),
      assigned_from: editForm.assigned_from || undefined,
      assigned_to: editForm.assigned_to || undefined,
      location: toNumberOrUndefined(editForm.location),
      project: editForm.project || undefined,
      operator: String(editForm.operator || '').trim(),
      notes: String(editForm.notes || '').trim(),
      request: toNumberOrUndefined(editForm.request),
      condition: String(editForm.condition || '').trim() || undefined,
    }

    setSavingEdit(true)
    setEditError('')
    try {
      const updated = await assetAssignmentApi.update(assignmentId, payload)
      if (updated && typeof updated === 'object') {
        setDetail(updated)
        setEditForm(buildEditForm(updated))
      } else {
        await loadDetail()
      }
      setEditMode(false)
      showToast('Asset assignment updated successfully.', 'success')
    } catch (err) {
      setEditError(err.message || 'Failed to update asset assignment.')
    } finally {
      setSavingEdit(false)
    }
  }, [assignmentId, editForm, loadDetail])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Assignment Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-assignment" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Assignment Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div className="d-flex align-items-center gap-2">
                <Button variant="outline-secondary" size="sm" onClick={handleBack}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
                <h5 className="mb-0">Assignment #{toText(resolveAssignmentId(detail))}</h5>
              </div>

              <div className="d-flex align-items-center gap-2">
                {can.update && !editMode && (
                  <Button variant="warning" size="sm" onClick={() => setEditMode(true)}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Edit Assignment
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

        <Row>
          <Col xl={12}>
            <Card>
              <CardHeader className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <h6 className="mb-0">Assignment Information</h6>
                <Badge bg={getStatusBadgeVariant(detail?.asset_assignment_status)} className="bg-opacity-10" style={{ color: 'inherit' }}>
                  {toText(detail?.asset_assignment_status)}
                </Badge>
              </CardHeader>
              <CardBody>
                {editMode ? (
                  <>
                    {editError && (
                      <Alert variant="danger" dismissible onClose={() => setEditError('')} className="mb-3">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                        {editError}
                      </Alert>
                    )}

                    <Row className="g-3">
                      <Col md={4}>
                        <UniversalSearchableDropdown
                          label="Company"
                          options={companyOptions}
                          value={companyId}
                          disabled
                          showIcon={false}
                          placeholder="Company"
                        />
                      </Col>

                      <Col md={4}>
                        <UniversalSearchableDropdown
                          label="Asset"
                          required
                          options={assetOptions}
                          value={editForm.asset}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, asset: e.target.value }))}
                          placeholder="Select asset..."
                          showIcon={false}
                        />
                      </Col>

                      <Col md={4}>
                        <UniversalSearchableDropdown
                          label="Request"
                          required
                          options={requestOptions}
                          value={editForm.request}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, request: e.target.value }))}
                          placeholder="Select approved request..."
                          showIcon={false}
                        />
                      </Col>

                      <Col md={4}>
                        <UniversalSearchableDropdown
                          label="Operator"
                          required
                          options={operatorDisplayOptions}
                          value={editForm.operator}
                          disabled
                          onChange={() => {}}
                          placeholder="Auto-filled from request..."
                          showIcon={false}
                        />
                      </Col>

                      <Col md={4}>
                        <Form.Group>
                          <Form.Label>Assigned From</Form.Label>
                          <Form.Control
                            type="date"
                            value={editForm.assigned_from}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, assigned_from: e.target.value }))}
                            disabled={savingEdit}
                          />
                        </Form.Group>
                      </Col>

                      <Col md={4}>
                        <Form.Group>
                          <Form.Label>Assigned To</Form.Label>
                          <Form.Control
                            type="date"
                            value={editForm.assigned_to}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, assigned_to: e.target.value }))}
                            disabled={savingEdit}
                          />
                        </Form.Group>
                      </Col>

                      <Col md={4}>
                        <UniversalSearchableDropdown
                          label="Location"
                          options={locationOptions}
                          value={editForm.location}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, location: e.target.value }))}
                          placeholder="Select location..."
                          showIcon={false}
                          isClearable
                        />
                      </Col>

                      <Col md={4}>
                        <UniversalSearchableDropdown
                          label="Project"
                          options={projectOptions}
                          value={editForm.project}
                          onChange={(e) => setEditForm((prev) => ({ ...prev, project: e.target.value }))}
                          placeholder="Select project..."
                          showIcon={false}
                          isClearable
                        />
                      </Col>

                      <Col md={8}>
                        <Form.Group>
                          <Form.Label>Notes</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            value={editForm.notes}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, notes: e.target.value }))}
                            disabled={savingEdit}
                          />
                        </Form.Group>
                      </Col>

                      <Col md={12}>
                        <Form.Group>
                          <Form.Label>Condition</Form.Label>
                          <Form.Control
                            type="text"
                            value={editForm.condition}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, condition: e.target.value }))}
                            disabled={savingEdit}
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  </>
                ) : (
                  <Row className="g-3">
                    <Col md={4}>
                      <small className="text-muted d-block">Company</small>
                      <div className="fw-medium">{toText(detail?.company_name || detail?.company_details?.company_name || detail?.company)}</div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Asset</small>
                      <div className="fw-medium">{toText(detail?.asset_name || detail?.asset)}</div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Asset Code</small>
                      <div className="fw-medium">{toText(detail?.asset_code)}</div>
                    </Col>

                    <Col md={4}>
                      <small className="text-muted d-block">Requester</small>
                      <div className="fw-medium">{toText(detail?.requester_information?.employee_full_name)}</div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Requester ID</small>
                      <div className="fw-medium">{toText(detail?.requester_information?.employee_id)}</div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Requester Type</small>
                      <div className="fw-medium">{toText(detail?.requester_information?.asset_request_type)}</div>
                    </Col>

                    <Col md={4}>
                      <small className="text-muted d-block">Operator</small>
                      <div className="fw-medium">
                        {toText(detail?.operator_information?.employee_full_name || detail?.operator_information?.employee_id)}
                      </div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Operator ID</small>
                      <div className="fw-medium">{toText(detail?.operator_information?.employee_id)}</div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Operator Type</small>
                      <div className="fw-medium">{toText(detail?.operator_information?.asset_request_type)}</div>
                    </Col>

                    <Col md={4}>
                      <small className="text-muted d-block">Assigned From</small>
                      <div className="fw-medium">{toText(detail?.assigned_from)}</div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Assigned To</small>
                      <div className="fw-medium">{toText(detail?.assigned_to)}</div>
                    </Col>

                    <Col md={4}>
                      <small className="text-muted d-block">Location</small>
                      <div className="fw-medium">
                        {toText(detail?.location_information?.location_name || detail?.location_information?.reference_id || detail?.location)}
                      </div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Project</small>
                      <div className="fw-medium">
                        {toText(detail?.project_information?.project_name || detail?.project_information?.project_code || detail?.project)}
                      </div>
                    </Col>
                    <Col md={4}>
                      <small className="text-muted d-block">Condition</small>
                      <div className="fw-medium">{toText(detail?.condition)}</div>
                    </Col>

                    <Col md={12}>
                      <small className="text-muted d-block">Notes</small>
                      <div className="fw-medium">{toText(detail?.notes)}</div>
                    </Col>
                  </Row>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => assetAssignmentApi.getHistory(assignmentId)}
          modelName="Asset Assignment"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetAssignmentDetailsPage
