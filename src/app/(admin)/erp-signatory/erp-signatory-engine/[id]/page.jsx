'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import { signatoryEngineApi } from '../utils/signatoryEngineApi'
import { signatoryLayerApi } from '../../erp-signatory-layers/utils/signatoryLayerApi'
import { projectSignatoryApi } from '../../../project-management/project-signatory/utils/projectSignatoryApi'
import CreateLayerModal from '../../erp-signatory-layers/components/CreateLayerModal'
import EditLayerModal from '../../erp-signatory-layers/components/EditLayerModal'
import ViewLayerModal from '../../erp-signatory-layers/components/ViewLayerModal'
import { useSignatoryLayerTableConfig } from '../../erp-signatory-layers/hooks/useSignatoryLayerTableConfig'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import useModulePermissions from '@/hooks/useModulePermissions'
import SmartTableSection from '@/components/table/SmartTableSection'

const FEATURE_NAME = 'erp-signatory-engine'

const EMPTY_LAYER_FORM = {
  name: '',
  layer_number: '',
  employee_ids: [],
  can_override: false,
}

const SignatoryEngineDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const engineId = params?.id
  const companyId = searchParams.get('company') || searchParams.get('company_id') || ''

  // Permissions for Signatory Engine
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Permissions for Signatory Layers
  const { loading: layersPermsLoading, can: layersCan } = useModulePermissions('erp-signatory-layers', [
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

  // Layer Management States
  const [employees, setEmployees] = useState([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [selectedLayer, setSelectedLayer] = useState(null)
  const [viewLayerDetail, setViewLayerDetail] = useState(null)
  const [loadingLayerDetail, setLoadingLayerDetail] = useState(false)
  const [submittingLayer, setSubmittingLayer] = useState(false)
  const [showCreateLayer, setShowCreateLayer] = useState(false)
  const [showEditLayer, setShowEditLayer] = useState(false)
  const [showViewLayer, setShowViewLayer] = useState(false)
  const [showDeleteLayer, setShowDeleteLayer] = useState(false)
  const [showRecordHistoryLayer, setShowRecordHistoryLayer] = useState(false)

  // Edit form states
  const [formData, setFormData] = useState({
    company: '',
    task_content_type: '',
    name: '',
    allow_time_limit: false,
    time_limit: '',
    allow_roles_to_override: false,
    allow_project_manager_first_signatory: false,
    allow_project_signatory: false,
    allow_project_manager_override: false,
    description: '',
  })

  const [layerFormData, setLayerFormData] = useState(EMPTY_LAYER_FORM)

  const patchLayerForm = (patch) => {
    setLayerFormData((prev) => {
      return {
        ...prev,
        ...patch,
      }
    })
  }

  const resetLayerForm = () => {
    setLayerFormData(EMPTY_LAYER_FORM)
  }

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
        allow_project_signatory: data.allow_project_signatory || false,
        allow_project_manager_override: data.allow_project_manager_override || false,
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

  const fetchEmployees = useCallback(async (compId) => {
    if (!compId) return
    setLoadingEmployees(true)
    try {
      const res = await signatoryLayerApi.getUtils(compId)
      setEmployees(res?.employees || [])
    } catch (err) {
      showToast(err.message || 'Failed to load employee list.', 'danger')
    } finally {
      setLoadingEmployees(false)
    }
  }, [])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  useEffect(() => {
    if (details?.company) {
      fetchEmployees(details.company)
    }
  }, [details?.company, fetchEmployees])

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
      if (key === 'allow_time_limit') {
        if (!value) {
          updated.time_limit = ''
        } else if (!prev.time_limit) {
          updated.time_limit = '0 00:00:00'
        }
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

  const parseTimeLimit = (str) => {
    const defaultVal = {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    }
    if (!str) return defaultVal
    const match = str.match(/^(\d+)\s([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/)
    if (!match) return defaultVal
    return {
      days: parseInt(match[1], 10),
      hours: parseInt(match[2], 10),
      minutes: parseInt(match[3], 10),
      seconds: parseInt(match[4], 10),
    }
  }

  const handleTimePartChange = (part, value) => {
    const parts = parseTimeLimit(formData.time_limit)
    parts[part] = parseInt(value, 10)

    const d = parts.days
    const hh = String(parts.hours).padStart(2, '0')
    const mm = String(parts.minutes).padStart(2, '0')
    const ss = String(parts.seconds).padStart(2, '0')

    const newTimeLimit = `${d} ${hh}:${mm}:${ss}`
    handleFormChange('time_limit', newTimeLimit)
  }

  const daysOptions = useMemo(() => Array.from({ length: 366 }, (_, i) => ({
    value: String(i),
    label: `${i} day${i !== 1 ? 's' : ''}`,
  })), [])

  const hoursOptions = useMemo(() => Array.from({ length: 24 }, (_, i) => ({
    value: String(i),
    label: `${String(i).padStart(2, '0')} hr${i !== 1 ? 's' : ''}`,
  })), [])

  const minutesOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
    value: String(i),
    label: `${String(i).padStart(2, '0')} min${i !== 1 ? 's' : ''}`,
  })), [])

  const secondsOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
    value: String(i),
    label: `${String(i).padStart(2, '0')} sec${i !== 1 ? 's' : ''}`,
  })), [])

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
        allow_project_signatory: details.allow_project_signatory || false,
        allow_project_manager_override: details.allow_project_manager_override || false,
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
        allow_project_signatory: formData.allow_project_signatory,
        allow_project_manager_override: formData.allow_project_manager_override,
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

  const openCreateLayer = () => {
    setLayerFormData({
      ...EMPTY_LAYER_FORM,
      layer_number: (layersPagination?.totalRecords || 0) + 1,
    })
    setShowCreateLayer(true)
  }

  const openEditLayer = (record) => {
    setSelectedLayer(record)
    resetLayerForm()
    setLoadingLayerDetail(true)
    setShowEditLayer(true)

    signatoryLayerApi.getDetailsById(record.id)
      .then((detail) => {
        setLayerFormData({
          name: detail.name || '',
          layer_number: detail.layer_number || '',
          employee_ids: detail.signatories ? detail.signatories.map((s) => s.employee_id) : [],
          can_override: detail.can_override || false,
        })
      })
      .catch((e) => {
        showToast(`Failed to load layer details: ${e.message}`, 'danger')
        setShowEditLayer(false)
      })
      .finally(() => setLoadingLayerDetail(false))
  }

  const openViewLayer = (record) => {
    setSelectedLayer(record)
    setViewLayerDetail(null)
    setLoadingLayerDetail(true)
    setShowViewLayer(true)

    signatoryLayerApi.getDetailsById(record.id)
      .then(setViewLayerDetail)
      .catch((e) => showToast(`Failed to load details: ${e.message}`, 'danger'))
      .finally(() => setLoadingLayerDetail(false))
  }

  const openDeleteLayer = (record) => {
    setSelectedLayer(record)
    setShowDeleteLayer(true)
  }

  const handleCreateLayer = async () => {
    const { name, layer_number, employee_ids } = layerFormData
    if (!name.trim() || !layer_number || !employee_ids.length) {
      showToast('Please fill all required fields.', 'warning')
      return
    }
    try {
      setSubmittingLayer(true)
      await signatoryLayerApi.create({
        engine: engineId,
        name: name.trim(),
        layer_number: Number(layer_number),
        signatories: employee_ids,
        can_override: layerFormData.can_override,
      })
      showToast('Layer created successfully.', 'success')
      setShowCreateLayer(false)
      resetLayerForm()
      loadLayers()
    } catch (e) {
      showToast(`Failed to create layer: ${e.message}`, 'danger')
    } finally {
      setSubmittingLayer(false)
    }
  }

  const handleEditLayer = async () => {
    const { name, layer_number, employee_ids } = layerFormData
    if (!name.trim() || !layer_number || !employee_ids.length) {
      showToast('Please fill all required fields.', 'warning')
      return
    }
    try {
      setSubmittingLayer(true)
      await signatoryLayerApi.update(selectedLayer.id, {
        name: name.trim(),
        layer_number: Number(layer_number),
        signatories: employee_ids,
        can_override: layerFormData.can_override,
      })
      showToast('Layer updated successfully.', 'success')
      setShowEditLayer(false)
      resetLayerForm()
      loadLayers()
    } catch (e) {
      showToast(`Failed to update layer: ${e.message}`, 'danger')
    } finally {
      setSubmittingLayer(false)
    }
  }

  const handleDeleteLayer = async () => {
    if (!selectedLayer) return
    try {
      setSubmittingLayer(true)
      await signatoryLayerApi.delete(selectedLayer.id)
      showToast('Layer deleted successfully.', 'success')
      setShowDeleteLayer(false)
      setSelectedLayer(null)
      loadLayers()
    } catch (e) {
      showToast(`Failed to delete layer: ${e.message}`, 'danger')
    } finally {
      setSubmittingLayer(false)
    }
  }

  // Layer Record Actions Setup for History Modals
  const layerRecordActions = useRecordActions({
    modelName: 'Signatory Layer',
    selectedCompany: companyId || details?.company,
    urlCompanyKey: 'company',
    historyApiFn: (id) => projectSignatoryApi.getHistory(id),
    modelHistoryApiFn: () => projectSignatoryApi.getHistory(null),
    recordLabel: (row) => row?.name || 'Signatory Layer',
  })

  useEffect(() => {
    if (showRecordHistoryLayer && selectedLayer) {
      layerRecordActions.setSelectedRecord(selectedLayer)
      layerRecordActions.recordHistoryModal.show()
      setShowRecordHistoryLayer(false)
    }
  }, [showRecordHistoryLayer, selectedLayer, layerRecordActions])

  const { columns: layerColumns, actions: layerActions } = useSignatoryLayerTableConfig({
    openView: openViewLayer,
    openEdit: openEditLayer,
    setSelectedLayer,
    setShowDelete: openDeleteLayer,
    setShowRecordHistory: setShowRecordHistoryLayer,
  })

  // Options mappings
  const contentOptions = useOpt(contents, 'model_name', 'display_name')

  // Find dynamic task type display name
  const taskTypeDisplay = useMemo(() => {
    const matchedContent = contents.find((c) => c.model_name === details?.task_type)
    return matchedContent ? matchedContent.display_name : details?.task_type
  }, [contents, details?.task_type])

  const handleLayerRowClick = (row) => {
    if (layersCan.view) {
      openViewLayer(row)
    }
  }

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || layersPermsLoading || pageLoading}
        subName="Signatory Engine"
        title="Signatory Engine Details"
        message={permissionsLoading || layersPermsLoading ? 'Checking Permissions...' : 'Loading...'}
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
                <DetailsFormField label="Company" xl={4} lg={4} md={6} sm={12}>
                  <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
                </DetailsFormField>

                <DetailsFormField label="Task Type" required xl={4} lg={4} md={6} sm={12}>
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
                  xl={4}
                  lg={4}
                  md={6}
                  sm={12}
                >
                  <Form.Control
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleFormChange('name', e.target.value)}
                    isInvalid={!!validationErrors.name}
                    maxLength={255}
                  />
                  {validationErrors.name && (
                    <Form.Control.Feedback type="invalid">
                      {validationErrors.name}
                    </Form.Control.Feedback>
                  )}
                </DetailsFormField>

                {/* Horizontal Switches Row */}
                <Col xl={12} lg={12} md={12} className="mt-2">
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 py-2">
                    <Form.Group>
                      <Form.Check
                        type="switch"
                        id="edit-allow-time-limit"
                        label="Allow Time Limit"
                        checked={formData.allow_time_limit}
                        onChange={(e) => handleFormChange('allow_time_limit', e.target.checked)}
                      />
                    </Form.Group>

                    <Form.Group>
                      <Form.Check
                        type="switch"
                        id="edit-allow-roles-override"
                        label="Allow Roles To Override"
                        checked={formData.allow_roles_to_override}
                        onChange={(e) => handleFormChange('allow_roles_to_override', e.target.checked)}
                      />
                    </Form.Group>

                    <Form.Group>
                      <Form.Check
                        type="switch"
                        id="edit-allow-pm-first"
                        label="Allow Project Manager First Signatory"
                        checked={formData.allow_project_manager_first_signatory}
                        onChange={(e) => handleFormChange('allow_project_manager_first_signatory', e.target.checked)}
                      />
                    </Form.Group>

                    <Form.Group>
                      <Form.Check
                        type="switch"
                        id="edit-allow-project-signatory"
                        label="Allow Project Signatory"
                        checked={formData.allow_project_signatory}
                        onChange={(e) => handleFormChange('allow_project_signatory', e.target.checked)}
                      />
                    </Form.Group>

                    <Form.Group>
                      <Form.Check
                        type="switch"
                        id="edit-allow-pm-override"
                        label="Allow Project Manager Override"
                        checked={formData.allow_project_manager_override}
                        onChange={(e) => handleFormChange('allow_project_manager_override', e.target.checked)}
                      />
                    </Form.Group>
                  </div>
                </Col>

                {formData.allow_time_limit && (
                  <DetailsFormField
                    label="Time Limit"
                    required
                    xl={12}
                    lg={12}
                    md={12}
                    sm={12}
                  >
                    <div className="d-flex align-items-center gap-3 flex-wrap">
                      <div className="flex-fill" style={{ minWidth: '100px' }}>
                        <Form.Label className="text-muted fs-11 mb-1 select-none">Days</Form.Label>
                        <UniversalSearchableDropdown
                          options={daysOptions}
                          value={String(parseTimeLimit(formData.time_limit).days)}
                          onChange={(e) => handleTimePartChange('days', e.target.value)}
                          showIcon={false}
                          searchable={true}
                          isClearable={false}
                          isInvalid={!!validationErrors.time_limit}
                        />
                      </div>

                      <div className="flex-fill" style={{ minWidth: '100px' }}>
                        <Form.Label className="text-muted fs-11 mb-1 select-none">Hours</Form.Label>
                        <UniversalSearchableDropdown
                          options={hoursOptions}
                          value={String(parseTimeLimit(formData.time_limit).hours)}
                          onChange={(e) => handleTimePartChange('hours', e.target.value)}
                          showIcon={false}
                          searchable={false}
                          isClearable={false}
                          isInvalid={!!validationErrors.time_limit}
                        />
                      </div>

                      <div className="flex-fill" style={{ minWidth: '100px' }}>
                        <Form.Label className="text-muted fs-11 mb-1 select-none">Minutes</Form.Label>
                        <UniversalSearchableDropdown
                          options={minutesOptions}
                          value={String(parseTimeLimit(formData.time_limit).minutes)}
                          onChange={(e) => handleTimePartChange('minutes', e.target.value)}
                          showIcon={false}
                          searchable={false}
                          isClearable={false}
                          isInvalid={!!validationErrors.time_limit}
                        />
                      </div>

                      <div className="flex-fill" style={{ minWidth: '100px' }}>
                        <Form.Label className="text-muted fs-11 mb-1 select-none">Seconds</Form.Label>
                        <UniversalSearchableDropdown
                          options={secondsOptions}
                          value={String(parseTimeLimit(formData.time_limit).seconds)}
                          onChange={(e) => handleTimePartChange('seconds', e.target.value)}
                          showIcon={false}
                          searchable={false}
                          isClearable={false}
                          isInvalid={!!validationErrors.time_limit}
                        />
                      </div>
                    </div>
                    {validationErrors.time_limit && (
                      <div className="text-danger small mt-1">
                        {validationErrors.time_limit}
                      </div>
                    )}
                  </DetailsFormField>
                )}

                <DetailsFormField label="Description" xl={12} lg={12} md={12} sm={12}>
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
          <DetailsField label="Allow Project Signatory">
            <span className={`badge bg-${details?.allow_project_signatory ? 'primary' : 'secondary'} fw-semibold fs-12`}>
              {details?.allow_project_signatory ? 'Yes' : 'No'}
            </span>
          </DetailsField>
          <DetailsField label="Allow Project Manager Override">
            <span className={`badge bg-${details?.allow_project_manager_override ? 'primary' : 'secondary'} fw-semibold fs-12`}>
              {details?.allow_project_manager_override ? 'Yes' : 'No'}
            </span>
          </DetailsField>
          <DetailsField label="Description" value={details?.description} xl={12} lg={12} md={12} sm={12} />
        </DetailsCard>

        {!isEditing && (
          <Row className="mt-3 g-3">
            <Col xs={12}>
              <SmartTableSection
                title="Signatory Approval Layers List"
                data={layers}
                columns={layerColumns}
                actions={layerActions}
                can={layersCan}
                searchPlaceholder="Search by layer name..."
                pagination={layersPagination}
                tableLoading={layersLoading}
                searchText={layersSearchText}
                onSearchChange={setLayersSearchText}
                headerActions={(
                  <div className="d-flex align-items-center gap-2">
                    {layersCan.create && (
                      <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:add-circle-broken"
                        onClick={openCreateLayer}
                      >
                        Add Layer
                      </AppButton>
                    )}
                    {layersCan.auditViewModel && (
                      <AppButton
                        variant="soft-secondary"
                        size="sm"
                        icon="solar:history-broken"
                        onClick={layerRecordActions.modelHistoryModal.show}
                      >
                        Audit History
                      </AppButton>
                    )}
                  </div>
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

        {/* Signatory Layer CRUD Modals */}
        <CreateLayerModal
          show={showCreateLayer}
          onHide={() => {
            setShowCreateLayer(false)
            resetLayerForm()
          }}
          selectedCompany={{
            company_name: details?.company_name || '',
          }}
          selectedEngine={details}
          formData={layerFormData}
          onChange={patchLayerForm}
          employees={employees}
          loadingEmployees={loadingEmployees}
          submitting={submittingLayer}
          onSubmit={handleCreateLayer}
        />

        <EditLayerModal
          show={showEditLayer}
          onHide={() => {
            setShowEditLayer(false)
            resetLayerForm()
            setSelectedLayer(null)
          }}
          layer={selectedLayer}
          formData={layerFormData}
          onChange={patchLayerForm}
          employees={employees}
          loadingEmployees={loadingEmployees}
          loadingDetail={loadingLayerDetail}
          submitting={submittingLayer}
          onSubmit={handleEditLayer}
        />

        <ViewLayerModal
          show={showViewLayer}
          onHide={() => {
            setShowViewLayer(false)
            setViewLayerDetail(null)
            setSelectedLayer(null)
          }}
          layer={viewLayerDetail}
          loading={loadingLayerDetail}
        />

        <DeleteConfirmModal
          show={showDeleteLayer}
          onHide={() => {
            setShowDeleteLayer(false)
            setSelectedLayer(null)
          }}
          onConfirm={handleDeleteLayer}
          title="Delete Signatory Layer"
          message="Are you sure you want to delete this signatory layer?"
          itemName={selectedLayer?.name || ''}
          submitting={submittingLayer}
        />

        {/* Related layers history/audit logs modals */}
        <ModuleActionModals recordActions={layerRecordActions} />

      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default SignatoryEngineDetailsPage
