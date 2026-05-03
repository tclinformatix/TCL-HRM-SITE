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
import SignatoryCard from '@/components/signatory/SignatoryCard'
import AssetRequestEditForm from '../components/AssetRequestEditForm'
import WorkflowActionPanel from '@/components/signatory/WorkflowActionPanel'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import { usePathname } from 'next/navigation'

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
  const patchUrl = useUrlFilter()
  const pathname = usePathname()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-request', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'approve',
    'reject',
    'override',
    'submit',
    'resubmit',
  ])

  const uiPermissions = useMemo(
    () => ({
      canView: hasPermission('view'),
      canCreate: hasPermission('create'),
      canUpdate: hasPermission('update'),
      canDelete: hasPermission('delete'),
      canAuditView: hasPermission('audit-view'),
      canApprove: hasPermission('approve'),
      canReject: hasPermission('reject'),
      canOverride: hasPermission('override'),
      canSubmit: hasPermission('submit'),
      canResubmit: hasPermission('resubmit'),
    }),
    [hasPermission],
  )

  const [request, setRequest] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [editError, setEditError] = useState('')
  const [workflowError, setWorkflowError] = useState('')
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

  // Workflow Action States
  const workflowLoading = submitting

  const loadRequest = useCallback(async () => {
    if (!requestId) return
    setPageLoading(true)
    try {
      const details = await assetRequestApi.getDetail(requestId)
      setRequest(details)

      const resolvedCompanyId = details?.company?.id || details?.company || details?.company_id
      if (resolvedCompanyId && !companyId) {
        patchUrl('company', resolvedCompanyId)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load asset request details.', 'danger')
    } finally {
      setPageLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

    const selectedDate = new Date(editForm.required_date)
    selectedDate.setHours(0, 0, 0, 0)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (selectedDate < today) {
      setEditError('Required Date cannot be in the past.')
      return
    }

    if (!editForm.description?.trim()) {
      setEditError('Description is required.')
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
      showToast('Asset request updated successfully.', 'success')
      setIsEditing(false)
      await loadRequest()
    } catch (err) {
      setEditError(err.message || 'Failed to update asset request.')
    } finally {
      setSubmitting(false)
    }
  }, [requestId, editForm, companyId, request, loadRequest])

  const handleWorkflowAction = useCallback(
    async (action) => {
      if (!requestId) return

      setSubmitting(true)
      setWorkflowError('')
      try {
        const apiMap = {
          submit: () => assetRequestApi.submit(requestId),
          resubmit: () => assetRequestApi.resubmit(requestId),
        }
        await apiMap[action]()
        showToast(`Request ${action}ed successfully.`, 'success')
        await loadRequest()
      } catch (err) {
        setWorkflowError(err.message || `Failed to ${action} request.`)
        showToast(err.message || `Failed to ${action} request.`, 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [requestId, loadRequest],
  )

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

  return (
    <PageAccessGuard featureName="asset-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Request Details" />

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
                {uiPermissions.canUpdate && (request?.status === 'DRAFT' || request?.status === 'REJECTED') && (
                  <Button variant="soft-info" size="sm" onClick={handleEditClick}>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                    Edit
                  </Button>
                )}
                {uiPermissions.canAuditView && (
                  <Button variant="soft-secondary" size="sm" onClick={recordHistory.show}>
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
              <AssetRequestEditForm
                editForm={editForm}
                editError={editError}
                handleEditChange={handleEditChange}
                setIsEditing={setIsEditing}
                handleSaveEdit={handleSaveEdit}
                submitting={submitting}
                requestTypes={requestTypes}
                projects={projects}
                categories={categories}
                subCategories={subCategories}
                durationTypes={durationTypes}
              />
            </Col>
          </Row>
        )}

        {/* Main Details */}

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
              <Col md={12} className="mb-3">
                <div className="d-flex align-items-center gap-2 mb-1 text-muted fs-13">
                  <IconifyIcon icon="solar:shield-check-broken" width={14} />
                  <span>Status</span>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <div>{getStatusBadge(request?.status_display)}</div>
                </div>
              </Col>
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

        {/* Action Panel before Signatories */}
        {workflowError && (
          <Alert variant="danger" className="mb-3" onClose={() => setWorkflowError('')} dismissible>
            {workflowError}
          </Alert>
        )}
        <div className="d-flex justify-content-end align-items-center mb-3">
          <WorkflowActionPanel status={request?.status} uiPermissions={uiPermissions} onAction={handleWorkflowAction} loadingAction={submitting} />
        </div>

        {/* Workflow / Signatories */}
        <div className="mb-4">
          <SignatoryCard
            signatory_details={request?.signatory_details || {}}
            objectId={requestId}
            modelName="assetrequest"
            status={request?.status}
            uiPermissions={uiPermissions}
            onActionSuccess={loadRequest}
          />
        </div>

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
