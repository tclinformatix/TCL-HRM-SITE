'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetRequestApi } from '../utils/assetRequestApi'
import { assetReturnRequestApi } from '@/app/(admin)/asset-management/my-asset-return-requests/utils/assetReturnRequestApi'
import AssetReturnRequestModal from '@/app/(admin)/asset-management/my-asset-return-requests/modals/AssetReturnRequestModal'
import { showToast } from '@/utils/toast'
import useTimedState from '@/hooks/useTimedState'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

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

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can: myAssetRequestCan } = useModulePermissions('my-asset-requests', [
    'view', 'create', 'update', 'delete', 'submit', 'resubmit', 'audit-view'
  ])
  const { loading: returnPermissionsLoading, can: returnCan } = useModulePermissions('my-asset-return-requests', ['create'])

  const can = useMemo(
    () => ({
      ...myAssetRequestCan,
    }),
    [myAssetRequestCan],
  )

  const canCreateReturn = useMemo(() => returnCan.create, [returnCan.create])

  const [request, setRequest] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [, setError] = useTimedState('')

  // Return request states
  const returnModal = useModal()
  const [returnCategories, setReturnCategories] = useState([])
  const [returnSubmitting, setReturnSubmitting] = useState(false)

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
  }, [requestId, searchParams, setReturnCategories, setError])

  useEffect(() => {
    loadRequest()
  }, [loadRequest])

  // Sync sub-categories when category changes in form
  useEffect(() => {
    if (isEditing && formData.category_id) {
      loadSubCategories(formData.category_id)
    }
  }, [isEditing, formData.category_id, loadSubCategories])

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
      setIsEditing(false)
      await loadRequest()
    } catch (err) {
      showToast(err.message || 'Failed to update asset request.', 'danger')
    } finally {
      setUpdating(false)
    }
  }

  const handleCancel = () => {
    setIsEditing(false)
    if (request) {
      setFormData({
        request_type: request.request_type || 'PERSONAL',
        project_id: request.project?.id || request.project || '',
        category_id: request.sub_category?.category?.id || request.category || '',
        sub_category_id: request.sub_category?.id || request.sub_category || '',
        quantity: request.quantity || 1,
        required_date: request.required_date || '',
        description: request.description || '',
        justification: request.justification || '',
        duration_type: request.duration_type || 'PERMANENT',
        duration_months: request.duration_months || '',
      })
    }
  }

  const handleBack = useCallback(() => {
    const companyId = request?.company_information?.company_pk || request?.company || searchParams.get('company') || ''
    const params = new URLSearchParams()
    if (companyId) params.set('company', String(companyId))
    router.push(`/asset-management/my-asset-requests?${params.toString()}`)
  }, [request, searchParams, router])

  const handleDeleteSuccess = () => {
    router.push('/asset-management/my-asset-requests')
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
      showToast(err.message || 'Failed to create asset return request.', 'danger')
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

  return (
    <PageAccessGuard featureName="my-asset-requests" requiredAction="view">
      <>
        <PageTitle title="Asset Request Details" />

        <DetailsPageHeader
          record={request}
          can={can}
          api={assetRequestApi}
          modelName="Asset Request"
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          onSubmitEdit={handleUpdate}
          onCancelEdit={handleCancel}
          onBack={handleBack}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => assetRequestApi.getHistory(requestId)}
          historyModelName={`Asset Request #${request?.request_code || request?.id || requestId}`}
          submitting={updating}
          enableWorkflow={true}
          workflowType="submit-resubmit"
          onWorkflowSuccess={loadRequest}
          canUpdate={can.update && request?.can_edit}
          canDelete={can.delete && request?.status?.toUpperCase() === 'DRAFT'}
          subTitle={
            <Badge bg={getStatusBadgeVariant(request?.status)} className="mt-1">
              {request?.status_display || toStatusLabel(request?.status)}
            </Badge>
          }
          extraActions={
            request?.asset_assignment?.status?.toUpperCase() === 'ASSIGNED' && canCreateReturn && (
              <AppButton
                variant="soft-danger"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap"
                onClick={returnModal.show}
                icon="solar:undo-left-round-broken"
              >
                Return Asset
              </AppButton>
            )
          }
        />

        <Row className="g-3">
          <Col xl={12}>
            <DetailsCard
              title="Request Information"
              isEditing={isEditing}
              editContent={
                <Form onSubmit={(e) => { e.preventDefault(); handleUpdate(); }}>
                  <Row className="g-3">
                    <DetailsFormField label="Request Type" required >
                      <UniversalSearchableDropdown
                        options={REQUEST_TYPE_OPTIONS}
                        value={formData.request_type}
                        onChange={(e) => handleFormChange('request_type', e.target.value)}
                        showIcon={false}
                      />
                    </DetailsFormField>

                    {formData.request_type === 'PROJECT' && (
                      <DetailsFormField label="Project" required >
                        <UniversalSearchableDropdown
                          options={projectOptions}
                          value={formData.project_id}
                          onChange={(e) => handleFormChange('project_id', e.target.value)}
                          placeholder="Select project..."
                          showIcon={false}
                        />
                      </DetailsFormField>
                    )}

                    <DetailsFormField label="Category" required >
                      <UniversalSearchableDropdown
                        options={categoryOptions}
                        value={formData.category_id}
                        onChange={(e) => handleFormChange('category_id', e.target.value)}
                        placeholder="Select category..."
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Sub Category" required>
                      <UniversalSearchableDropdown
                        options={subCategoryOptions}
                        value={formData.sub_category_id}
                        onChange={(e) => handleFormChange('sub_category_id', e.target.value)}
                        placeholder="Select sub category..."
                        showIcon={false}
                        disabled={!formData.category_id}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Duration Type" required >
                      <UniversalSearchableDropdown
                        options={DURATION_TYPE_OPTIONS}
                        value={formData.duration_type}
                        onChange={(e) => handleFormChange('duration_type', e.target.value)}
                        showIcon={false}
                      />
                    </DetailsFormField>

                    {formData.duration_type === 'TEMPORARY' && (
                      <DetailsFormField
                        label="Duration (Months)"
                        required
                        type="number"
                        min="1"
                        value={formData.duration_months}
                        onChange={(e) => handleFormChange('duration_months', e.target.value)}
                      />
                    )}

                    <DetailsFormField
                      label="Quantity"
                      required
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) => handleFormChange('quantity', e.target.value)}
                    />

                    <DetailsFormField
                      label="Required By"
                      required
                      type="date"
                      value={formData.required_date}
                      onChange={(e) => handleFormChange('required_date', e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                    />

                    <DetailsFormField
                      label="Description"
                      required
                      xl={12} lg={12} md={12} sm={12}
                    >
                      <Form.Control
                        as="textarea"
                        rows={3}
                        value={formData.description}
                        onChange={(e) => handleFormChange('description', e.target.value)}
                        required
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Justification"
                      required
                      xl={12} lg={12} md={12} sm={12}
                    >
                      <Form.Control
                        as="textarea"
                        rows={3}
                        value={formData.justification}
                        onChange={(e) => handleFormChange('justification', e.target.value)}
                        required
                      />
                    </DetailsFormField>
                  </Row>
                </Form>
              }
            >
              <DetailsField label="Company" value={request?.company_information?.company_name} />
              <DetailsField label="Requester">
                <span className="fw-semibold text-primary fs-13">
                  {toText(request?.requester?.employee_name || request?.employee_name)}
                </span>
              </DetailsField>
              <DetailsField label="Request Type" value={request?.request_type_display || toStatusLabel(request?.request_type)} />
              {request?.request_type === 'PROJECT' && (
                <DetailsField label="Project" value={request?.project?.project_name || request?.project_name} />
              )}
              <DetailsField label="Category" value={request?.sub_category?.category?.name || request?.category_name} />
              <DetailsField label="Sub Category" value={request?.sub_category?.name || request?.sub_category_name} />
              <DetailsField label="Quantity" value={request?.quantity} />
              <DetailsField label="Required Date" value={formatDate(request?.required_date)} />
              <DetailsField label="Duration Type" value={request?.duration_type_display || toStatusLabel(request?.duration_type)} />
              {request?.duration_type === 'TEMPORARY' && (
                <DetailsField label="Duration (Months)" value={request?.duration_months} />
              )}
              
              {/* Workflow Status Fields */}
              <DetailsField label="Status">
                <Badge bg={getStatusBadgeVariant(request?.status)}>
                  {request?.status_display || toStatusLabel(request?.status)}
                </Badge>
              </DetailsField>
              <DetailsField label="Requested At" value={formatDate(request?.created_at)} />
              {request?.submitted_at && (
                <DetailsField label="Submitted At" value={formatDate(request?.submitted_at)} />
              )}

              {/* Assigned Asset Fields */}
              {request?.asset_assignment && (
                <>
                  {request?.asset_assignment?.status?.toUpperCase() !== 'PENDING' && (
                    <>
                      <DetailsField label="Assigned Asset">
                        <span
                          className="fw-semibold text-primary cursor-pointer hover-underline fs-13"
                          onClick={() => router.push(`/asset-management/asset/${request.asset_assignment.asset_id}`)}>
                          {toText(request?.asset_assignment?.asset_name)}
                        </span>
                      </DetailsField>
                      <DetailsField label="Assigned Asset Category" value={toText(request?.asset_assignment?.asset_category)} />
                      <DetailsField label="Assigned Asset Sub Category" value={toText(request?.asset_assignment?.asset_sub_category)} />
                    </>
                  )}
                  <DetailsField label="Assignment Status">
                    <Badge
                      bg={request?.asset_assignment?.status?.toUpperCase() === 'ASSIGNED' ? 'success' : 'warning'}
                      className={`bg-opacity-10 fw-normal ${request?.asset_assignment?.status?.toUpperCase() === 'ASSIGNED' ? 'text-success' : 'text-warning'}`}>
                      {toText(request?.asset_assignment?.status)}
                    </Badge>
                  </DetailsField>
                </>
              )}

              <DetailsField label="Description" xl={12} lg={12} md={12} sm={12}>
                <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                  {toText(request?.description)}
                </p>
              </DetailsField>
              <DetailsField label="Justification" xl={12} lg={12} md={12} sm={12}>
                <p className="fw-semibold mb-0 bg-light p-2 rounded text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                  {toText(request?.justification)}
                </p>
              </DetailsField>
            </DetailsCard>
          </Col>
        </Row>

        {!isEditing && (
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
        )}

        <AssetReturnRequestModal
          show={returnModal.open}
          onHide={returnModal.hide}
          onSave={handleReturnSave}
          company={request?.company_information?.company_pk || request?.company || searchParams.get('company')}
          categoryOptions={returnCategories}
          submitting={returnSubmitting}
          initialData={returnInitialData}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetRequestDetailsPage
