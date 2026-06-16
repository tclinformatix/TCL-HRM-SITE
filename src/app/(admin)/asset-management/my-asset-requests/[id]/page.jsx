'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Card, CardBody, CardHeader, Col, Dropdown, Form, Row, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { usePagePermissions, usePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetRequestApi } from '../utils/assetRequestApi'
import { assetReturnRequestApi } from '@/app/(admin)/asset-management/my-asset-return-requests/utils/assetReturnRequestApi'
import AssetReturnRequestModal from '@/app/(admin)/asset-management/my-asset-return-requests/modals/AssetReturnRequestModal'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

const REQUEST_TYPE_OPTIONS = [
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'PROJECT', label: 'Project' },
]

const DURATION_TYPE_OPTIONS = [
  { value: 'PERMANENT', label: 'Permanent' },
  { value: 'TEMPORARY', label: 'Temporary' },
]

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

const AssetRequestDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const requestId = params?.id
  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('my-asset-requests', ['view', 'update', 'submit', 'resubmit', 'delete'])
  const { loading: returnPermissionsLoading, hasPermission: hasReturnPermission } = usePagePermissions('my-asset-return-requests', ['create'])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      submit: hasPermission('submit'),
      resubmit: hasPermission('resubmit'),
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
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useTimedState('')
  const deleteModal = useModal()

  // Return request states
  const canCreateReturn = useMemo(() => hasReturnPermission('create'), [hasReturnPermission])
  const returnModal = useModal()
  const [returnCategories, setReturnCategories] = useState([])
  const [returnSubmitting, setReturnSubmitting] = useState(false)
  const [returnError, setReturnError] = useTimedState('')

  // Form State
  const [formData, setFormData] = useState({
    request_type: '',
    project_id: '',
    category_id: '',
    sub_category_id: '',
    quantity: 1,
    required_date: '',
    description: '',
    justification: '',
    duration_type: '',
    duration_months: '',
  })

  // Options State
  const [categoryOptions, setCategoryOptions] = useState([])
  const [projectOptions, setProjectOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])

  const searchParams = useSearchParams()

  const handleSubmit = async () => {
    await handleAction('submit')
  }

  const handleResubmit = async () => {
    await handleAction('resubmit')
  }

  const loadSubCategories = useCallback(
    async (categoryId) => {
      const companyId = request?.company_information?.company_pk || request?.company || searchParams.get('company')
      if (!companyId || !categoryId) {
        setSubCategoryOptions([])
        return
      }
      try {
        const utils = await assetRequestApi.getUtils(companyId, categoryId)
        setSubCategoryOptions(
          Array.isArray(utils?.sub_categories) ? utils.sub_categories.map((s) => ({ value: String(s.id), label: s.sub_category_name })) : [],
        )
      } catch (err) {
        setSubCategoryOptions([])
      }
    },
    [request?.company_information?.company_pk, request?.company, searchParams],
  )

  const loadRequest = useCallback(async () => {
    if (!requestId) return

    setPageLoading(true)
    setError('')
    try {
      const details = await assetRequestApi.getDetails(requestId)
      setRequest(details)

      // Initialize Form
      setFormData({
        request_type: details?.request_type || 'PERSONAL',
        project_id: details?.project?.id || details?.project || '',
        category_id: details?.sub_category?.category?.id || details?.category || '',
        sub_category_id: details?.sub_category?.id || details?.sub_category || '',
        quantity: details?.quantity || 1,
        required_date: details?.required_date || '',
        description: details?.description || '',
        justification: details?.justification || '',
        duration_type: details?.duration_type || 'PERMANENT',
        duration_months: details?.duration_months || '',
      })

      // Load Utils (Categories & Projects)
      const companyId = details?.company_information?.company_pk || details?.company || searchParams.get('company')
      if (companyId) {
        const utils = await assetRequestApi.getUtils(companyId)
        setCategoryOptions(Array.isArray(utils?.categories) ? utils.categories.map((c) => ({ value: String(c.id), label: c.name })) : [])
        setProjectOptions(Array.isArray(utils?.projects) ? utils.projects.map((p) => ({ value: String(p.project_code), label: p.project_name })) : [])

        const categoryId = details?.sub_category?.category?.id || details?.category
        if (categoryId) {
          const subUtils = await assetRequestApi.getUtils(companyId, categoryId)
          setSubCategoryOptions(
            Array.isArray(subUtils?.sub_categories) ? subUtils.sub_categories.map((s) => ({ value: String(s.id), label: s.sub_category_name })) : [],
          )
        }

        // Load Return categories if there is an assignment
        if (details?.asset_assignment) {
          try {
            const returnUtils = await assetReturnRequestApi.getUtils(companyId)
            setReturnCategories(
              Array.isArray(returnUtils?.categories)
                ? returnUtils.categories.map((c) => ({ value: String(c.id), label: c.name }))
                : []
            )
          } catch (err) {
            console.error('Failed to load return categories', err)
          }
        }
      }
    } catch (err) {
      setError(err?.message || 'Failed to load asset request details.')
      showToast(err.message || 'Failed to load asset request details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [requestId, searchParams, setReturnCategories])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  // Sync sub-categories when category changes in form
  useEffect(() => {
    if (editMode && formData.category_id) {
      loadSubCategories(formData.category_id)
    }
  }, [editMode, formData.category_id, loadSubCategories])

  useEffect(() => {
    const code = request?.request_code || (request?.id ? `#${request.id}` : '')
    const title = code ? `Request Details - ${code} - NEXORA` : 'Request Details - NEXORA'
    document.title = title
    return () => {
      document.title = 'NEXORA'
    }
  }, [request?.id, request?.request_code])

  const handleFormChange = (key, value) => {
    setFormData((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'category_id') {
        next.sub_category_id = ''
      }
      if (key === 'duration_type' && value === 'PERMANENT') {
        next.duration_months = ''
      }
      return next
    })
  }

  const handleUpdate = async () => {
    setUpdating(true)
    try {
      const payload = {
        request_type: formData.request_type,
        sub_category: Number(formData.sub_category_id),
        quantity: Number(formData.quantity),
        description: formData.description.trim(),
        justification: formData.justification.trim(),
        required_date: formData.required_date,
        duration_type: formData.duration_type,
        duration_months: formData.duration_type === 'PERMANENT' ? null : Number(formData.duration_months),
      }

      if (formData.request_type === 'PROJECT') {
        payload.project = formData.project_id
      } else {
        payload.project = null
      }

      await assetRequestApi.update(requestId, payload)
      showToast('Asset request updated successfully.', 'success')
      setEditMode(false)
      await loadRequest()
    } catch (err) {
      showToast(err.message || 'Failed to update asset request.', 'danger')
    } finally {
      setUpdating(false)
    }
  }

  const handleAction = async (action) => {
    setActionLoading(true)
    try {
      let result
      if (action === 'submit') result = await assetRequestApi.submit(requestId)
      if (action === 'resubmit') result = await assetRequestApi.resubmit(requestId)
      if (action === 'delete') {
        if (window.confirm('Are you sure you want to delete this request?')) {
          await assetRequestApi.delete(requestId)
          showToast('Request deleted successfully.', 'success')
          router.push('/asset-management/my-asset-requests')
          return
        } else {
          setActionLoading(false)
          return
        }
      }

      showToast(result?.message || `Request ${action}ted successfully.`, 'success')
      await loadRequest()
    } catch (err) {
      showToast(err.message || `Failed to ${action} request.`, 'danger')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteConfirm = async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await assetRequestApi.delete(requestId)
      showToast('Asset request deleted successfully.', 'success')
      deleteModal.hide()
      router.push('/asset-management/my-asset-requests')
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset request.')
      showToast(err.message || 'Failed to delete asset request.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const returnInitialData = useMemo(() => {
    if (!request?.asset_assignment) return null
    return {
      category_id: String(request?.sub_category?.category?.id || request?.category || ''),
      sub_category_id: String(request?.sub_category?.id || request?.sub_category || ''),
      assignment: String(request?.asset_assignment?.assignment_id || ''),
      reason: '',
      condition: '',
    }
  }, [request])

  const handleReturnSave = async (data) => {
    setReturnSubmitting(true)
    setReturnError('')
    try {
      const companyId = request?.company_information?.company_pk || request?.company || searchParams.get('company')
      const response = await assetReturnRequestApi.create(data)
      showToast('Asset return request created successfully.', 'success')
      returnModal.hide()
      const pk = response?.pk || response?.id
      if (pk) {
        router.push(`/asset-management/my-asset-return-requests/${pk}?company=${companyId}`)
      } else {
        await loadRequest()
      }
    } catch (err) {
      setReturnError(err.message || 'Failed to create asset return request.')
    } finally {
      setReturnSubmitting(false)
    }
  }

  if (permissionsLoading || returnPermissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Request Details"
        message={permissionsLoading || returnPermissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  const canEdit = can.update && request?.can_edit
  const canSubmit = request?.can_submit && can.submit
  const canResubmit = request?.can_resubmit && can.resubmit

  // const signatoryHistory = request?.signatory_history?.results || []

  return (
    <PageAccessGuard featureName="my-asset-requests" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Request Details" />

        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <AppButton variant="outline-secondary" size="sm" onClick={() => router.push('/asset-management/my-asset-requests')}>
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
                {!editMode && (
                  <>
                    {canSubmit && (
                      <AppButton variant="success" size="sm" className="d-inline-flex align-items-center text-nowrap" disabled={actionLoading} onClick={handleSubmit}>
                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                        {actionLoading ? 'Submitting...' : 'Submit'}
                      </AppButton>
                    )}
                    {canResubmit && (
                      <AppButton variant="primary" size="sm" className="d-inline-flex align-items-center text-nowrap" disabled={actionLoading} onClick={handleResubmit}>
                        <IconifyIcon icon="solar:restart-broken" className="me-1" />
                        {actionLoading ? 'Resubmitting...' : 'Resubmit'}
                      </AppButton>
                    )}
                    {canEdit && (
                      <AppButton variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={() => setEditMode(true)}>
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit Request
                      </AppButton>
                    )}
                    {can.delete && request?.status?.toUpperCase() === 'DRAFT' && (
                      <AppButton variant="danger" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={deleteModal.show}>
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                        Delete Request
                      </AppButton>
                    )}
                    {request?.asset_assignment?.status?.toUpperCase() === 'ASSIGNED' && canCreateReturn && (
                      <AppButton variant="danger" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={returnModal.show}>
                        <IconifyIcon icon="solar:undo-left-round-broken" className="me-1" />
                        Return Asset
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

        {editMode ? (
          <Card>
            <CardHeader className="py-2">
              <h6 className="mb-0">Edit Asset Request</h6>
            </CardHeader>
            <CardBody>
              <Row className="g-3">
                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Request Type"
                    required
                    options={REQUEST_TYPE_OPTIONS}
                    value={formData.request_type}
                    onChange={(e) => handleFormChange('request_type', e.target.value)}
                    showIcon={false}
                  />
                </Col>

                {formData.request_type === 'PROJECT' && (
                  <Col md={6}>
                    <UniversalSearchableDropdown
                      label="Project"
                      required
                      options={projectOptions}
                      value={formData.project_id}
                      onChange={(e) => handleFormChange('project_id', e.target.value)}
                      placeholder="Select project..."
                      showIcon={false}
                    />
                  </Col>
                )}

                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Category"
                    required
                    options={categoryOptions}
                    value={formData.category_id}
                    onChange={(e) => handleFormChange('category_id', e.target.value)}
                    placeholder="Select category..."
                    showIcon={false}
                  />
                </Col>

                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Sub Category"
                    required
                    options={subCategoryOptions}
                    value={formData.sub_category_id}
                    onChange={(e) => handleFormChange('sub_category_id', e.target.value)}
                    placeholder="Select sub category..."
                    showIcon={false}
                    disabled={!formData.category_id}
                  />
                </Col>

                <Col md={6}>
                  <UniversalSearchableDropdown
                    label="Duration Type"
                    required
                    options={DURATION_TYPE_OPTIONS}
                    value={formData.duration_type}
                    onChange={(e) => handleFormChange('duration_type', e.target.value)}
                    showIcon={false}
                  />
                </Col>

                {formData.duration_type === 'TEMPORARY' && (
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>
                        Duration (Months) <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="number"
                        min="1"
                        value={formData.duration_months}
                        onChange={(e) => handleFormChange('duration_months', e.target.value)}
                        required
                      />
                    </Form.Group>
                  </Col>
                )}

                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      Quantity <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => handleFormChange('quantity', e.target.value)}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={6}>
                  <Form.Group>
                    <Form.Label>
                      Required By <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="date"
                      value={formData.required_date}
                      onChange={(e) => handleFormChange('required_date', e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={12}>
                  <Form.Group>
                    <Form.Label>
                      Description <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      value={formData.description}
                      onChange={(e) => handleFormChange('description', e.target.value)}
                      required
                    />
                  </Form.Group>
                </Col>

                <Col md={12}>
                  <Form.Group>
                    <Form.Label>
                      Justification <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      value={formData.justification}
                      onChange={(e) => handleFormChange('justification', e.target.value)}
                      required
                    />
                  </Form.Group>
                </Col>
              </Row>
            </CardBody>
          </Card>
        ) : (
          <>
            <Row className="g-3">
              <Col xl={8}>
                <Card className="h-100">
                  <CardHeader className="py-2">
                    <h6 className="mb-0">Request Information</h6>
                  </CardHeader>
                  <CardBody>
                    <Row className="g-3">
                      <Col md={6}>
                        <label className="text-muted small mb-1">Company</label>
                        <p className="fw-medium mb-0">{toText(request?.company_information?.company_name)}</p>
                      </Col>
                      <Col md={6}>
                        <label className="text-muted small mb-1">Requester</label>
                        <p className="fw-medium mb-0">{toText(request?.requester?.employee_name || request?.employee_name)}</p>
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
                        <hr className="my-2" />
                      </Col>
                      <Col md={12}>
                        <label className="text-muted small mb-1">Description</label>
                        <p className="fw-medium mb-0">{toText(request?.description)}</p>
                      </Col>
                      <Col md={12}>
                        <label className="text-muted small mb-1">Justification</label>
                        <p className="fw-medium mb-0">{toText(request?.justification)}</p>
                      </Col>
                    </Row>
                  </CardBody>
                </Card>
              </Col>

              <Col xl={4}>
                <div className="d-grid gap-3">
                  <Card>
                    <CardHeader className="py-2">
                      <h6 className="mb-0">Workflow Status</h6>
                    </CardHeader>
                    <CardBody className="p-0">
                      <Table borderless className="mb-0">
                        <tbody>
                          <tr>
                            <td className="text-muted ps-3 py-2">Status</td>
                            <td className="text-end pe-3 py-2">
                              <Badge bg={getStatusBadgeVariant(request?.status)}>{request?.status_display || toStatusLabel(request?.status)}</Badge>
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

                  {request?.asset_assignment && (
                    <Card>
                      <CardHeader className="py-2 d-flex align-items-center justify-content-between">
                        <h6 className="mb-0">Assigned Asset</h6>
                        {request?.asset_assignment?.status?.toUpperCase() === 'ASSIGNED' && canCreateReturn && (
                          <AppButton
                            variant="link"
                            size="sm"
                            className="p-0 text-decoration-none text-danger d-inline-flex align-items-center"
                            onClick={returnModal.show}>
                            <IconifyIcon icon="solar:undo-left-round-broken" className="me-1" />
                            Return Asset
                          </AppButton>
                        )}
                      </CardHeader>
                      <CardBody className="p-0">
                        <Table borderless className="mb-0 align-middle">
                          <tbody>
                            {request?.asset_assignment?.status?.toUpperCase() !== 'PENDING' && (
                              <>
                                <tr>
                                  <td className="text-muted ps-3 py-2 small">Asset Name</td>
                                  <td
                                    className="text-end pe-3 py-2 fw-medium text-primary cursor-pointer hover-underline"
                                    onClick={() => router.push(`/asset-management/asset/${request.asset_assignment.asset_id}`)}>
                                    {toText(request?.asset_assignment?.asset_name)}
                                  </td>
                                </tr>
                                <tr>
                                  <td className="text-muted ps-3 py-2 small">Category</td>
                                  <td className="text-end pe-3 py-2">{toText(request?.asset_assignment?.asset_category)}</td>
                                </tr>
                                <tr>
                                  <td className="text-muted ps-3 py-2 small">Sub Category</td>
                                  <td className="text-end pe-3 py-2">{toText(request?.asset_assignment?.asset_sub_category)}</td>
                                </tr>
                              </>
                            )}
                            <tr>
                              <td className="text-muted ps-3 py-2 small">Status</td>
                              <td className="text-end pe-3 py-2">
                                <Badge 
                                  bg={request?.asset_assignment?.status?.toUpperCase() === 'ASSIGNED' ? 'success' : 'warning'} 
                                  className={`bg-opacity-10 fw-normal ${request?.asset_assignment?.status?.toUpperCase() === 'ASSIGNED' ? 'text-success' : 'text-warning'}`}>
                                  {toText(request?.asset_assignment?.status)}
                                </Badge>
                              </td>
                            </tr>
                          </tbody>
                        </Table>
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
          </>
        )}

        <RecordHistoryModal
          show={recordHistory.open}
          onHide={recordHistory.hide}
          fetchData={() => assetRequestApi.getHistory(requestId)}
          modelName={`Asset Request #${request?.request_code || request?.id || requestId}`}
        />

        <AssetReturnRequestModal
          show={returnModal.open}
          onHide={returnModal.hide}
          onSave={handleReturnSave}
          company={request?.company_information?.company_pk || request?.company || searchParams.get('company')}
          categoryOptions={returnCategories}
          submitting={returnSubmitting}
          error={returnError}
          initialData={returnInitialData}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          onConfirm={handleDeleteConfirm}
          submitting={deleting}
          error={deleteError}
          title="Delete Asset Request"
          message={`Are you sure you want to delete asset request #${request?.request_code || request?.id || requestId}?`}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetRequestDetailsPage
