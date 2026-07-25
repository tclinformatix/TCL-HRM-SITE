'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import { signatoryEngineApi } from '../utils/signatoryEngineApi'
import { signatoryLayerApi } from '../../erp-signatory-layers/utils/signatoryLayerApi'
import CreateLayerModal from '../../erp-signatory-layers/modals/CreateLayerModal'
import EditLayerModal from '../../erp-signatory-layers/modals/EditLayerModal'
import ViewLayerModal from '../../erp-signatory-layers/modals/ViewLayerModal'
import EditEngineModal from '../modals/EditEngineModal'
import { useSignatoryLayerTableConfig } from '../../erp-signatory-layers/hooks/useSignatoryLayerTableConfig'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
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
  const [showEditEngine, setShowEditEngine] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Options states
  const [contents, setContents] = useState([])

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
  const [selectedLayer, setSelectedLayer] = useState(null)
  const [viewLayerDetail, setViewLayerDetail] = useState(null)
  const [loadingLayerDetail, setLoadingLayerDetail] = useState(false)
  const [submittingLayer, setSubmittingLayer] = useState(false)
  const [showCreateLayer, setShowCreateLayer] = useState(false)
  const [showEditLayer, setShowEditLayer] = useState(false)
  const [showViewLayer, setShowViewLayer] = useState(false)
  const [showDeleteLayer, setShowDeleteLayer] = useState(false)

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
      const data = await signatoryEngineApi.getData(companyId, engineId)
      setDetails(data)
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
    loadLayers()
  }, [loadLayers])

  const handleBack = () => {
    router.push(`/erp-signatory/erp-signatory-engine?company=${companyId || details?.company || ''}`)
  }

  const handleUpdateEngine = async (formData) => {
    setSubmitting(true)
    try {
      const updateData = {
        name: formData.name.trim(),
        description: formData.description ? formData.description.trim() : '',
        allow_time_limit: formData.allow_time_limit,
        time_limit: formData.time_limit || null,
        allow_project_manager_first_signatory: formData.allow_project_manager_first_signatory,
        allow_project_signatory: formData.allow_project_signatory,
        allow_roles_to_override: formData.allow_roles_to_override,
        allow_project_manager_override: formData.allow_project_manager_override,
        allow_line_manager_first_signatory: formData.allow_line_manager_first_signatory,
        allow_department_head_first_signatory: formData.allow_department_head_first_signatory,
      }
      await signatoryEngineApi.update(engineId, updateData)
      showToast('Signatory Engine updated successfully.', 'success')
      setShowEditEngine(false)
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
        setSelectedLayer(detail)
        setLayerFormData({
          name: detail.name || '',
          layer_number: detail.layer_number || '',
          employee_ids: detail.signatories ? detail.signatories.map((s) => s.employee_id) : [],
          signatories: detail.signatories || [],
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

  // Setup record actions hook for layers
  const layerRecordActions = useRecordActions({
    modelName: 'Signatory Layer',
    basePath: '/erp-signatory/erp-signatory-layers',
    selectedCompany: companyId || details?.company || '',
    deleteApiFn: signatoryLayerApi.delete,
    historyApiFn: (id) => signatoryLayerApi.getHistory(id),
    modelHistoryApiFn: () => signatoryLayerApi.getHistory(null),
    recordLabel: (row) => row?.name || 'Signatory Layer',
    onDeleteSuccess: () => loadLayers(),
  })

  // Table Configuration for Signatory Layers
  const { columns: layerColumns, actions: layerActions } = useSignatoryLayerTableConfig({
    onView: openViewLayer,
    onEdit: openEditLayer,
    onDelete: openDeleteLayer,
    onHistory: (record) => layerRecordActions.recordHistoryModal.show(record),
  })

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
        <PageTitle title="Signatory Engine Details" />

        <DetailsPageHeader
          record={details}
          can={can}
          api={signatoryEngineApi}
          modelName="Signatory Engine"
          onBack={handleBack}
          setIsEditing={() => setShowEditEngine(true)}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => signatoryEngineApi.getHistory(engineId)}
        />

        <DetailsCard title="Signatory Engine Specifications">
          <DetailsField label="Name" value={details?.name} />
          <DetailsField label="Company" value={details?.company_name} />
          <DetailsField label="Task Type" value={details?.task_type_name || details?.task_type} />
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
          <DetailsField label="Allow Line Manager First Signatory">
            <span className={`badge bg-${details?.allow_line_manager_first_signatory ? 'primary' : 'secondary'} fw-semibold fs-12`}>
              {details?.allow_line_manager_first_signatory ? 'Yes' : 'No'}
            </span>
          </DetailsField>
          <DetailsField label="Allow Department Head First Signatory">
            <span className={`badge bg-${details?.allow_department_head_first_signatory ? 'primary' : 'secondary'} fw-semibold fs-12`}>
              {details?.allow_department_head_first_signatory ? 'Yes' : 'No'}
            </span>
          </DetailsField>
          <DetailsField label="Description" value={details?.description} xl={12} lg={12} md={12} sm={12} />
        </DetailsCard>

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

        {/* Engine Edit Modal */}
        <EditEngineModal
          show={showEditEngine}
          onHide={() => setShowEditEngine(false)}
          engine={details}
          onSubmit={handleUpdateEngine}
          submitting={submitting}
        />

        {/* Signatory Layer CRUD Modals */}
        <CreateLayerModal
          show={showCreateLayer}
          onHide={() => {
            setShowCreateLayer(false)
            resetLayerForm()
          }}
          companyId={companyId || details?.company || ''}
          selectedCompany={{
            company_name: details?.company_name || '',
          }}
          selectedEngine={details}
          formData={layerFormData}
          onChange={patchLayerForm}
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
          companyId={companyId || details?.company || ''}
          layer={selectedLayer}
          formData={layerFormData}
          onChange={patchLayerForm}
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
