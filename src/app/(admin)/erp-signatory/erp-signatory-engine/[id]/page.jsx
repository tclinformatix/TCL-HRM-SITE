'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import { signatoryEngineApi } from '../utils/signatoryEngineApi'
import { signatoryLayerApi } from '../../erp-signatory-layers/utils/signatoryLayerApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import useModulePermissions from '@/hooks/useModulePermissions'
import SmartTableSection from '@/components/table/SmartTableSection'

const FEATURE_NAME = 'erp-signatory-engine'

const SignatoryEngineDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const engineId = params?.id
  const companyId = searchParams.get('company') || searchParams.get('company_id') || ''

  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Options states
  const [contents, setContents] = useState([])
  const [validationErrors, setValidationErrors] = useState({})

  // Related layers states
  const [layers, setLayers] = useState([])
  const [layersLoading, setLayersLoading] = useState(false)
  const [layersSearchText, setLayersSearchText] = useState('')
  const [layersPage, setLayersPage] = useState(1)
  const [layersPageSize, setLayersPageSize] = useState(10)
  const [layersPagination, setLayersPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalRecords: 0,
  })

  // Edit form state
  const [formData, setFormData] = useState({
    company: '',
    task_content_type: '',
    name: '',
    allow_time_limit: false,
    time_limit: '',
    allow_roles_to_override: false,
    allow_project_manager_first_signatory: false,
    description: '',
  })

  const loadDetails = useCallback(async () => {
    if (!engineId) return
    setPageLoading(true)
    try {
      // 1. Fetch options
      const utils = await signatoryEngineApi.getUtils()
      setContents(utils?.contents || [])

      // 2. Fetch record details
      const data = await signatoryEngineApi.getData(companyId, engineId)
      setDetails(data)

      // 3. Initialize form data
      setFormData({
        company: data.company || '',
        task_content_type: data.task_type || '',
        name: data.name || '',
        allow_time_limit: data.allow_time_limit || false,
        time_limit: data.time_limit || '',
        allow_roles_to_override: data.allow_roles_to_override || false,
        allow_project_manager_first_signatory: data.allow_project_manager_first_signatory || false,
        description: data.description || '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load signatory engine details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [engineId, companyId])

  const loadLayers = useCallback(async () => {
    if (!engineId) return
    setLayersLoading(true)
    try {
      const res = await signatoryLayerApi.getLayers(engineId, layersPage, layersPageSize, layersSearchText)
      if (res) {
        setLayers(res.results || [])
        setLayersPagination({
          currentPage: layersPage,
          totalPage: Math.ceil(res.count / layersPageSize) || 1,
          totalRecords: res.count || 0,
        })
      }
    } catch (err) {
      showToast(err.message || 'Failed to load signatory layers.', 'danger')
    } finally {
      setLayersLoading(false)
    }
  }, [engineId, layersPage, layersPageSize, layersSearchText])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  useEffect(() => {
    if (!isEditing) {
      loadLayers()
    }
  }, [loadLayers, isEditing])

  const handleBack = () => {
    router.push(`/erp-signatory/erp-signatory-engine?company=${companyId || details?.company || ''}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => {
      const updated = {
        ...prev,
        [key]: value,
      }
      if (key === 'allow_time_limit' && !value) {
        updated.time_limit = ''
      }
      return updated
    })
    if (validationErrors[key]) {
      setValidationErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        company: details.company || '',
        task_content_type: details.task_type || '',
        name: details.name || '',
        allow_time_limit: details.allow_time_limit || false,
        time_limit: details.time_limit || '',
        allow_roles_to_override: details.allow_roles_to_override || false,
        allow_project_manager_first_signatory: details.allow_project_manager_first_signatory || false,
        description: details.description || '',
      })
    }
    setValidationErrors({})
    setIsEditing(false)
  }

  const validateForm = () => {
    const errors = {}
    if (!String(formData.company ?? '').trim()) {
      errors.company = 'Company is required.'
    }
    if (!String(formData.task_content_type ?? '').trim()) {
      errors.task_content_type = 'Task Type is required.'
    }
    if (!String(formData.name ?? '').trim()) {
      errors.name = 'Name is required.'
    }
    if (formData.allow_time_limit) {
      const regex = /^\d+\s([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/
      if (!formData.time_limit.trim()) {
        errors.time_limit = 'Time Limit is required'
      } else if (!regex.test(formData.time_limit)) {
        errors.time_limit = 'Format must be: D HH:MM:SS'
      }
    }
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!validateForm()) return

    setSubmitting(true)
    try {
      const updateData = {
        company: formData.company,
        task_content_type: formData.task_content_type,
        name: formData.name.trim(),
        allow_time_limit: formData.allow_time_limit,
        time_limit: formData.allow_time_limit ? formData.time_limit : '',
        allow_roles_to_override: formData.allow_roles_to_override,
        allow_project_manager_first_signatory: formData.allow_project_manager_first_signatory,
        description: formData.description ? formData.description.trim() : '',
      }
      await signatoryEngineApi.update(engineId, updateData)
      showToast('Signatory Engine updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update signatory engine.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSuccess = () => {
    showToast('Signatory Engine deleted successfully.', 'success')
    router.push(`/erp-signatory/erp-signatory-engine?company=${companyId || details?.company || ''}`)
  }

  // Options mappings
  const contentOptions = useOpt(contents, 'model_name', 'display_name')

  // Find dynamic task type display name
  const taskTypeDisplay = useMemo(() => {
    const matchedContent = contents.find((c) => c.model_name === details?.task_type)
    return matchedContent ? matchedContent.display_name : details?.task_type
  }, [contents, details?.task_type])

  // Columns for layers list
  const layerColumns = useMemo(() => [
    {
      key: 'name',
      label: 'Name',
      render: (value) => <span className="fw-semibold text-dark">{value || '—'}</span>
    },
    {
      key: 'layer_number',
      label: 'Layer',
      align: 'center',
      render: (val) => <Badge bg="primary" className="fs-12 px-2.5 py-1.5">Layer {val}</Badge>
    },
    {
      key: 'signatories_count',
      label: 'Signatories',
      align: 'center',
      render: (val) => <Badge bg="success" className="fs-12 px-2.5 py-1.5">{val}</Badge>
    }
  ], [])

  const handleLayerRowClick = (row) => {
    router.push(`/erp-signatory/erp-signatory-layers?company=${details?.company || companyId}&engine=${engineId}&search=${row.name}`)
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Signatory Engine"
        title="Signatory Engine Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Signatory Engine' : 'Signatory Engine Details'} />

        <DetailsPageHeader
          record={details}
          can={can}
          api={signatoryEngineApi}
          modelName="Signatory Engine"
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => signatoryEngineApi.getHistory(engineId)}
        />

        <DetailsCard
          title="Signatory Engine Specifications"
          isEditing={isEditing}
          editContent={
            <Form onSubmit={handleSubmitEdit}>
              <Row className="g-3">
                <DetailsFormField label="Company">
                  <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
                </DetailsFormField>

                <DetailsFormField label="Task Type" required>
                  <UniversalSearchableDropdown
                    options={contentOptions}
                    value={formData.task_content_type}
                    onChange={(e) => handleFormChange('task_content_type', e.target.value)}
                    placeholder="Select Task Type"
                    showIcon={false}
                    isInvalid={!!validationErrors.task_content_type}
                  />
                  {validationErrors.task_content_type && (
                    <div className="text-danger small mt-1">{validationErrors.task_content_type}</div>
                  )}
                </DetailsFormField>

                <DetailsFormField
                  label="Name"
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  isInvalid={!!validationErrors.name}
                  maxLength={255}
                />

                <Col xl={6} lg={6} sm={12} className="d-flex align-items-center mt-3">
                  <Form.Group>
                    <Form.Check
                      type="switch"
                      id="edit-allow-time-limit"
                      label="Allow Time Limit"
                      checked={formData.allow_time_limit}
                      onChange={(e) => handleFormChange('allow_time_limit', e.target.checked)}
                    />
                  </Form.Group>
                </Col>

                <Col xl={6} lg={6} sm={12} className="d-flex align-items-center mt-3">
                  <Form.Group>
                    <Form.Check
                      type="switch"
                      id="edit-allow-roles-override"
                      label="Allow Roles To Override"
                      checked={formData.allow_roles_to_override}
                      onChange={(e) => handleFormChange('allow_roles_to_override', e.target.checked)}
                    />
                  </Form.Group>
                </Col>

                <Col xl={12} lg={12} sm={12} className="d-flex align-items-center mt-3">
                  <Form.Group>
                    <Form.Check
                      type="switch"
                      id="edit-allow-pm-first"
                      label="Allow Project Manager First Signatory"
                      checked={formData.allow_project_manager_first_signatory}
                      onChange={(e) => handleFormChange('allow_project_manager_first_signatory', e.target.checked)}
                    />
                  </Form.Group>
                </Col>

                {formData.allow_time_limit && (
                  <DetailsFormField
                    label="Time Limit"
                    required
                    type="text"
                    placeholder="e.g., 1 00:00:00 for 1 day, 0 02:00:00 for 2 hours"
                    value={formData.time_limit}
                    onChange={(e) => handleFormChange('time_limit', e.target.value)}
                    isInvalid={!!validationErrors.time_limit}
                  />
                )}

                <DetailsFormField label="Description">
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="Enter a description (optional)"
                    value={formData.description}
                    onChange={(e) => handleFormChange('description', e.target.value)}
                    maxLength={500}
                  />
                </DetailsFormField>
              </Row>
            </Form>
          }
        >
          <DetailsField label="Name" value={details?.name} />
          <DetailsField label="Company" value={details?.company_name} />
          <DetailsField label="Task Type" value={taskTypeDisplay} />
          <DetailsField label="Allow Time Limit">
            <span className={`badge bg-${details?.allow_time_limit ? 'primary' : 'secondary'} fw-semibold fs-12`}>
              {details?.allow_time_limit ? 'Yes' : 'No'}
            </span>
          </DetailsField>
          {details?.allow_time_limit && (
            <DetailsField label="Time Limit" value={details?.time_limit} fontMonospace />
          )}
          <DetailsField label="Allow Roles To Override">
            <span className={`badge bg-${details?.allow_roles_to_override ? 'primary' : 'secondary'} fw-semibold fs-12`}>
              {details?.allow_roles_to_override ? 'Yes' : 'No'}
            </span>
          </DetailsField>
          <DetailsField label="Allow Project Manager First Signatory">
            <span className={`badge bg-${details?.allow_project_manager_first_signatory ? 'primary' : 'secondary'} fw-semibold fs-12`}>
              {details?.allow_project_manager_first_signatory ? 'Yes' : 'No'}
            </span>
          </DetailsField>
          <DetailsField label="Description" value={details?.description} xl={12} lg={12} md={12} sm={12} />
        </DetailsCard>

        {!isEditing && (
          <Row className="mt-3 g-3">
            <Col xs={12}>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div className="d-flex align-items-center gap-2">
                  <h6 className="mb-0 fs-14 text-dark fw-bold">Signatory Approval Layers</h6>
                  <span className="badge bg-light text-dark border-light-subtle rounded-pill font-monospace">
                    {layersPagination.totalRecords}
                  </span>
                </div>
              </div>
              <SmartTableSection
                data={layers}
                columns={layerColumns}
                can={{
                  delete: false,
                  auditView: false,
                  view: true,
                }}
                searchPlaceholder="Search by layer name..."
                pagination={layersPagination}
                tableLoading={layersLoading}
                searchText={layersSearchText}
                onSearchChange={setLayersSearchText}
                searchActions={(
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    icon="solar:add-circle-broken"
                    onClick={() => router.push(`/erp-signatory/erp-signatory-layers?company=${details?.company || companyId}&engine=${engineId}`)}>
                    Manage Layers
                  </AppButton>
                )}
                pageSize={layersPageSize}
                onPageSizeChange={(size) => {
                  setLayersPageSize(size)
                  setLayersPage(1)
                }}
                onPageChange={setLayersPage}
                company={details?.company || companyId}
                onRowClick={handleLayerRowClick}
                rowClassName="entity-list-row cursor-pointer"
                emptyText="No Signatory Layers found for this engine."
                selectCompanyText="Select A Company To Load Layers."
              />
            </Col>
          </Row>
        )}

      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default SignatoryEngineDetailsPage
