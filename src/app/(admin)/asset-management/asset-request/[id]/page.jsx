'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetRequestApi } from '../utils/assetRequestApi'

const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const getStatusBadge = (status) => {
  const s = String(status || '').toUpperCase()
  let bg = 'secondary'
  if (s === 'SUBMITTED' || s === 'PENDING') bg = 'warning'
  if (s === 'APPROVED' || s === 'COMPLETED') bg = 'success'
  if (s === 'REJECTED' || s === 'CANCELLED') bg = 'danger'
  if (s === 'DRAFT') bg = 'dark'

  return (
    <Badge bg={bg} className="bg-opacity-10 text-capitalize px-3 py-1 fw-medium" style={{ color: `var(--bs-${bg})` }}>
      {status?.toLowerCase()?.replace(/_/g, ' ') || 'unknown'}
    </Badge>
  )
}

const DetailRow = ({ label, value, icon, col = 6 }) => (
  <Col md={col} className="mb-3">
    <div className="d-flex align-items-center gap-2 mb-1 text-muted fs-13">
      {icon && <IconifyIcon icon={icon} width={14} />}
      <span>{label}</span>
    </div>
    <div className="fw-medium text-dark">{toText(value)}</div>
  </Col>
)

const AssetRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = params?.id
  const companyId = searchParams.get('company')
  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-request', ['view', 'update', 'delete', 'audit-view'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const [request, setRequest] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editError, setEditError] = useState('')
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [projects, setProjects] = useState([])
  const [requestTypes, setRequestTypes] = useState([])
  const [durationTypes, setDurationTypes] = useState([])
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({
    request_type: '',
    project: '',
    sub_category: '',
    category: '',
    quantity: 1,
    description: '',
    justification: '',
    required_date: '',
    duration_type: 'PERMANENT',
    duration_months: '',
  })

  const loadRequest = useCallback(async () => {
    if (!requestId) return
    setPageLoading(true)
    setError('')
    try {
      const details = await assetRequestApi.getDetail(requestId)
      setRequest(details)
    } catch (err) {
      setError(err.message || 'Failed to load asset request details.')
    } finally {
      setPageLoading(false)
    }
  }, [requestId])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  const loadEditUtils = useCallback(async () => {
    const resolvedCompanyId = companyId || request?.company?.id || request?.company || request?.company_id
    if (!resolvedCompanyId) return

    const data = await assetRequestApi.getUtils(resolvedCompanyId, request?.sub_category?.category?.id || null)
    setCategories(data.categories || [])
    setSubCategories(data.sub_categories || [])
    setProjects(data.projects || [])
    setRequestTypes(Object.entries(data.request_type || {}).map(([id, name]) => ({ id, name })))
    setDurationTypes(Object.entries(data.duration_type || {}).map(([id, name]) => ({ id, name })))
  }, [companyId, request])

  const handleEditClick = useCallback(async () => {
    try {
      setEditError('')
      await loadEditUtils()
      setEditForm({
        request_type: request?.request_type || '',
        project: request?.project || '',
        sub_category: request?.sub_category?.id || '',
        category: request?.sub_category?.category?.id || '',
        quantity: request?.quantity || 1,
        description: request?.description || '',
        justification: request?.justification || '',
        required_date: request?.required_date || '',
        duration_type: request?.duration_type || 'PERMANENT',
        duration_months: request?.duration_months || '',
      })
      setIsEditing(true)
    } catch (err) {
      setEditError(err.message || 'Failed to load edit options.')
    }
  }, [loadEditUtils, request])

  const handleEditChange = useCallback(
    async (key, value) => {
      setEditForm((prev) => {
        const next = { ...prev, [key]: value }
        if (key === 'category') {
          next.sub_category = ''
        }
        if (key === 'request_type' && value === 'PERSONAL') {
          next.project = ''
        }
        if (key === 'duration_type' && value === 'PERMANENT') {
          next.duration_months = ''
        }
        return next
      })

      if (key === 'category') {
        const resolvedCompanyId = companyId || request?.company?.id || request?.company || request?.company_id
        if (!resolvedCompanyId || !value) {
          setSubCategories([])
          return
        }
        try {
          const data = await assetRequestApi.getUtils(resolvedCompanyId, value)
          setSubCategories(data.sub_categories || [])
        } catch {
          setSubCategories([])
        }
      }
    },
    [companyId, request],
  )

  const handleSaveEdit = useCallback(async () => {
    if (!requestId) return
    if (!editForm.sub_category) {
      setEditError('Sub Category is required.')
      return
    }
    if (!editForm.quantity || Number(editForm.quantity) < 1) {
      setEditError('Quantity must be at least 1.')
      return
    }
    if (!editForm.required_date) {
      setEditError('Required Date is required.')
      return
    }
    if (editForm.request_type === 'PROJECT' && !editForm.project) {
      setEditError('Project is required for project requests.')
      return
    }
    if (editForm.duration_type === 'TEMPORARY' && (!editForm.duration_months || Number(editForm.duration_months) < 1)) {
      setEditError('Duration Months is required for temporary requests.')
      return
    }

    setSubmitting(true)
    setEditError('')
    try {
      const payload = {
        ...editForm,
        company: companyId || request?.company?.id || request?.company || request?.company_id || '',
        duration_months: editForm.duration_type === 'PERMANENT' ? null : Number(editForm.duration_months),
        quantity: Number(editForm.quantity),
        project: editForm.request_type === 'PROJECT' ? editForm.project : null,
      }
      delete payload.category
      delete payload.requester

      await assetRequestApi.update(requestId, payload)
      setIsEditing(false)
      await loadRequest()
    } catch (err) {
      setEditError(err.message || 'Failed to update asset request.')
    } finally {
      setSubmitting(false)
    }
  }, [requestId, editForm, companyId, request, loadRequest])

  useEffect(() => {
    const title = request?.sub_category?.name ? `Request: ${request.sub_category.name} - NEXORA` : 'Asset Request Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [request])

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Request Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  const signatoryLayers = request?.signatory_details || {}

  return (
    <PageAccessGuard featureName="asset-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Request Details" />

        {error && (
          <Row>
            <Col xl={12}>
              <Alert variant="danger" className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" />
                {error}
              </Alert>
            </Col>
          </Row>
        )}

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom pb-3">
              <div className="d-flex align-items-center gap-3">
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => router.push(`/asset-management/asset-request${companyId ? `?company=${companyId}` : ''}`)}>
                  <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                  Back
                </Button>
                <div>
                  <h5 className="mb-1">{request?.sub_category?.name || 'Asset Request'}</h5>
                  <div className="d-flex align-items-center gap-2 fs-13 text-muted">
                    <span>ID: #{request?.id}</span>
                    <span className="text-secondary opacity-50">•</span>
                    <span>Created on {formatDate(request?.created_at)}</span>
                  </div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2">
                {getStatusBadge(request?.status_display)}
                {can.update && (
                  <Button variant="soft-info" size="sm" className="ms-2" onClick={handleEditClick}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Edit
                  </Button>
                )}
                {can.auditView && (
                  <Button variant="soft-secondary" size="sm" className="ms-2" onClick={recordHistory.show}>
                    <IconifyIcon icon="solar:history-broken" className="me-1" />
                    History
                  </Button>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {isEditing && (
          <Row className="mb-3">
            <Col xl={12}>
              <Card className="shadow-sm border-0">
                <CardHeader className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                  <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:pen-2-broken" className="text-info" />
                    Edit Asset Request
                  </h6>
                </CardHeader>
                <CardBody>
                  {editError && <Alert variant="danger">{editError}</Alert>}

                  <Row className="g-3">
                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Request Type"
                        required
                        options={requestTypes.map((t) => ({ value: t.id, label: t.name }))}
                        value={editForm.request_type}
                        onChange={(e) => handleEditChange('request_type', e.target.value)}
                      />
                    </Col>

                    {editForm.request_type === 'PROJECT' && (
                      <Col md={12}>
                        <UniversalSearchableDropdown
                          label="Project"
                          required
                          options={projects.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
                          value={editForm.project}
                          onChange={(e) => handleEditChange('project', e.target.value)}
                          placeholder="Select Project..."
                        />
                      </Col>
                    )}

                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Category"
                        options={categories.map((c) => ({ value: c.id, label: c.name }))}
                        value={editForm.category}
                        onChange={(e) => handleEditChange('category', e.target.value)}
                        placeholder="Select Category..."
                      />
                    </Col>

                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Sub Category"
                        required
                        options={subCategories.map((sc) => ({ value: sc.id, label: sc.sub_category_name }))}
                        value={editForm.sub_category}
                        onChange={(e) => handleEditChange('sub_category', e.target.value)}
                        placeholder="Select Sub Category..."
                        disabled={!editForm.category}
                      />
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Quantity <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          min="1"
                          value={editForm.quantity}
                          onChange={(e) => handleEditChange('quantity', e.target.value)}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>
                          Required Date <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="date"
                          value={editForm.required_date}
                          onChange={(e) => handleEditChange('required_date', e.target.value)}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={6}>
                      <UniversalSearchableDropdown
                        label="Duration Type"
                        required
                        options={durationTypes.map((d) => ({ value: d.id, label: d.name }))}
                        value={editForm.duration_type}
                        onChange={(e) => handleEditChange('duration_type', e.target.value)}
                      />
                    </Col>

                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Duration Months {editForm.duration_type === 'TEMPORARY' && <span className="text-danger">*</span>}</Form.Label>
                        <Form.Control
                          type="number"
                          min="1"
                          value={editForm.duration_months}
                          onChange={(e) => handleEditChange('duration_months', e.target.value)}
                          disabled={editForm.duration_type === 'PERMANENT'}
                          placeholder={editForm.duration_type === 'PERMANENT' ? 'N/A' : 'Enter months...'}
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Description</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={editForm.description}
                          onChange={(e) => handleEditChange('description', e.target.value)}
                          placeholder="Tell us what you need..."
                        />
                      </Form.Group>
                    </Col>

                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Justification</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={editForm.justification}
                          onChange={(e) => handleEditChange('justification', e.target.value)}
                          placeholder="Why is this asset necessary?"
                        />
                      </Form.Group>
                    </Col>

                    <Col xs={12} className="d-flex justify-content-end gap-2 mt-2">
                      <Button variant="outline-secondary" onClick={() => setIsEditing(false)} disabled={submitting}>
                        Cancel
                      </Button>
                      <Button variant="primary" onClick={handleSaveEdit} disabled={submitting}>
                        {submitting ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Saving...
                          </>
                        ) : (
                          'Save Changes'
                        )}
                      </Button>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        <Row>
          {/* Main Details */}
          <Col lg={8}>
            <Card className="mb-4 shadow-sm border-0">
              <CardHeader className="bg-transparent border-bottom py-3">
                <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:document-text-broken" className="text-primary" />
                  General Information
                </h6>
              </CardHeader>
              <CardBody>
                <Row>
                  <DetailRow label="Requester" value={request?.requester?.employee_name} icon="solar:user-broken" />
                  <DetailRow label="Employee ID" value={request?.requester?.employee_id} icon="solar:id-card-broken" />
                  <DetailRow label="Category" value={request?.sub_category?.category?.name} icon="solar:widget-broken" />
                  <DetailRow label="Sub Category" value={request?.sub_category?.name} icon="solar:widget-2-broken" />
                  <DetailRow label="Request Type" value={request?.request_type_display} icon="solar:transfer-horizontal-broken" />
                  <DetailRow label="Project" value={request?.project || 'N/A'} icon="solar:case-broken" />
                </Row>
              </CardBody>
            </Card>

            <Card className="mb-4 shadow-sm border-0">
              <CardHeader className="bg-transparent border-bottom py-3">
                <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:notes-broken" className="text-primary" />
                  Request Specifics
                </h6>
              </CardHeader>
              <CardBody>
                <Row className="mb-4">
                  <DetailRow label="Quantity" value={request?.quantity} icon="solar:box-broken" col={3} />
                  <DetailRow label="Required Date" value={formatDate(request?.required_date)} icon="solar:calendar-date-broken" col={3} />
                  <DetailRow label="Duration Type" value={request?.duration_type_display} icon="solar:clock-circle-broken" col={3} />
                  <DetailRow label="Duration (Months)" value={request?.duration_months || 'N/A'} icon="solar:history-broken" col={3} />
                </Row>

                <div className="mb-4">
                  <label className="text-muted fs-13 mb-2 d-block">Description</label>
                  <div className="p-3 bg-light rounded-3 text-dark border-start border-4 border-primary">
                    {request?.description || 'No description provided.'}
                  </div>
                </div>

                <div className="mb-2">
                  <label className="text-muted fs-13 mb-2 d-block">Justification</label>
                  <div className="p-3 bg-light rounded-3 text-dark border-start border-4 border-info">
                    {request?.justification || 'No justification provided.'}
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Workflow / Signatories */}
            <Card className="shadow-sm border-0">
              <CardHeader className="bg-transparent border-bottom py-3">
                <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-primary" />
                  Approval Workflow
                </h6>
              </CardHeader>
              <CardBody className="p-0">
                <Table responsive hover className="mb-0">
                  <thead className="bg-light bg-opacity-50">
                    <tr>
                      <th className="border-0 ps-3">Layer</th>
                      <th className="border-0">Approver</th>
                      <th className="border-0">Designation</th>
                      <th className="border-0">Status</th>
                      <th className="border-0">Action At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(signatoryLayers).length > 0 ? (
                      Object.keys(signatoryLayers)
                        .sort((a, b) => Number(a) - Number(b))
                        .map((layerIdx) =>
                          signatoryLayers[layerIdx].map((signatory, sIdx) => (
                            <tr key={`${layerIdx}-${sIdx}`}>
                              <td className="ps-3 align-middle">
                                <span className="badge bg-secondary bg-opacity-10 text-secondary rounded-pill px-2">Layer {layerIdx}</span>
                              </td>
                              <td className="align-middle">
                                <div className="d-flex align-items-center gap-2">
                                  <div
                                    className="avatar-xs d-flex align-items-center justify-content-center rounded-circle bg-soft-primary text-primary fw-bold"
                                    style={{ width: 32, height: 32, fontSize: 11 }}>
                                    {signatory.sequence_approver_informtion?.full_name
                                      ?.split(' ')
                                      .map((n) => n[0])
                                      .join('')
                                      .slice(0, 2)
                                      .toUpperCase()}
                                  </div>
                                  <div>
                                    <div className="fw-medium fs-14">{signatory.sequence_approver_informtion?.full_name}</div>
                                    <div className="text-muted fs-12">{signatory.sequence_approver_informtion?.id}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="align-middle fs-13 text-muted">
                                {signatory.sequence_approver_informtion?.designation_title}
                                <div className="fs-11 text-opacity-50">{signatory.sequence_approver_informtion?.department_name}</div>
                              </td>
                              <td className="align-middle">{getStatusBadge(signatory.status)}</td>
                              <td className="align-middle fs-13 text-muted">{signatory.action_at || '—'}</td>
                            </tr>
                          )),
                        )
                    ) : (
                      <tr>
                        <td colSpan="5" className="text-center py-4 text-muted">
                          No signatory workflow defined.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </CardBody>
            </Card>
          </Col>

          {/* Side Info */}
          <Col lg={4}>
            <Card className="shadow-sm border-0 h-100">
              <CardHeader className="bg-transparent border-bottom py-3">
                <h6 className="card-title mb-0 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:info-circle-broken" className="text-primary" />
                  Additional Information
                </h6>
              </CardHeader>
              <CardBody>
                <div className="mb-4">
                  <label className="text-muted fs-12 text-uppercase fw-bold ls-1 mb-2 d-block">Timeline</label>
                  <div className="timeline-thin ms-1">
                    <div className="timeline-item pb-3 position-relative ps-4 ms-2 border-start">
                      <div className="position-absolute start-0 top-0 translate-middle-x bg-white" style={{ marginTop: 4 }}>
                        <div className="rounded-circle bg-success" style={{ width: 10, height: 10 }}></div>
                      </div>
                      <div className="fs-13 fw-medium">Request Created</div>
                      <div className="fs-12 text-muted">{formatDate(request?.created_at)}</div>
                    </div>
                    <div className="timeline-item position-relative ps-4 ms-2 border-start border-transparent">
                      <div className="position-absolute start-0 top-0 translate-middle-x bg-white" style={{ marginTop: 4 }}>
                        <div className="rounded-circle bg-warning" style={{ width: 10, height: 10 }}></div>
                      </div>
                      <div className="fs-13 fw-medium">Currently: {request?.status_display}</div>
                      <div className="fs-12 text-muted">Last updated {formatDate(request?.updated_at)}</div>
                    </div>
                  </div>
                </div>

                <hr className="my-4 opacity-10" />

                <div>
                  <label className="text-muted fs-12 text-uppercase fw-bold ls-1 mb-2 d-block">Modification Requests</label>
                  {request?.modification_request_comments && request.modification_request_comments.length > 0 ? (
                    request.modification_request_comments.map((comment, idx) => (
                      <div key={idx} className="alert alert-soft-warning fs-13 mb-2 p-2">
                        <div className="d-flex align-items-start gap-2">
                          <IconifyIcon icon="solar:chat-line-broken" className="mt-1" />
                          <div>
                            <div className="fw-medium">{comment.comment}</div>
                            <div className="fs-11 opacity-75 mt-1">Requested at {formatDate(comment.created_at)}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-muted fs-13 mt-1 fst-italic">No modification requests yet.</div>
                  )}
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => assetRequestApi.getHistory(requestId)}
          modelName="Asset Request"
        />

        <style jsx global>{`
          .ls-1 {
            letter-spacing: 0.5px;
          }
          .timeline-thin .border-start {
            border-color: #e9ebec !important;
          }
          .timeline-thin .border-transparent {
            border-color: transparent !important;
          }
          .bg-soft-primary {
            background-color: rgba(52, 131, 255, 0.1) !important;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default AssetRequestDetailsPage
