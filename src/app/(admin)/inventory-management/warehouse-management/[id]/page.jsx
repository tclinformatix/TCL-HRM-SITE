'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { warehouseApi } from '../utils/warehouseApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

const WarehouseDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const warehouseId = params?.id

  const recordHistory = useModal()
  const deleteModal = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'warehouse-management': ['view', 'update', 'delete', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('warehouse-management', 'view'),
      update: hasPermission('warehouse-management', 'update'),
      delete: hasPermission('warehouse-management', 'delete'),
      auditView: hasPermission('warehouse-management', 'audit-view'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Options arrays for edit dropdowns
  const [warehouseTypes, setWarehouseTypes] = useState({})
  const [projects, setProjects] = useState([])
  const [costCenters, setCostCenters] = useState([])

  // Edit form states
  const [formData, setFormData] = useState({
    name: '',
    warehouse_type: '',
    project: '',
    cost_center: '',
    address: '',
    is_active: true,
  })

  const loadDropdownOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await warehouseApi.getUtils(companyId)
      setWarehouseTypes(utils?.warehouse_types || {})
      setProjects(Array.isArray(utils?.projects) ? utils.projects : [])
      setCostCenters(Array.isArray(utils?.cost_centers) ? utils.cost_centers : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  const loadDetails = useCallback(async () => {
    if (!warehouseId) return
    setPageLoading(true)
    try {
      const data = await warehouseApi.getDetails(warehouseId)
      setDetails(data)

      // Initialize form data
      setFormData({
        name: data.name || '',
        warehouse_type: data.warehouse_type || '',
        project: data.project || '',
        cost_center: data.cost_center || '',
        address: data.address || '',
        is_active: !!data.is_active,
      })

      const compId = data.company || searchParams.get('company')
      if (compId) {
        await loadDropdownOptions(compId)
      }
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load warehouse details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [warehouseId, searchParams, loadDropdownOptions])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/warehouse-management?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        name: details.name || '',
        warehouse_type: details.warehouse_type || '',
        project: details.project || '',
        cost_center: details.cost_center || '',
        address: details.address || '',
        is_active: !!details.is_active,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.warehouse_type || !formData.project || !formData.address?.trim()) {
      showToast('Name, Warehouse Type, Project, and Address are required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        name: formData.name.trim(),
        warehouse_type: formData.warehouse_type,
        project: formData.project,
        cost_center: formData.cost_center || null,
        address: formData.address.trim(),
        is_active: formData.is_active,
      }

      await warehouseApi.update(warehouseId, patchData)
      showToast('Warehouse updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update warehouse.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConfirm = useCallback(async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await warehouseApi.delete(warehouseId)
      deleteModal.hide()
      showToast('Warehouse deleted successfully.', 'success')
      const defaultCompany = details?.company || searchParams.get('company') || ''
      router.push(`/inventory-management/warehouse-management?company=${defaultCompany}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }, [warehouseId, deleteModal, router, details?.company, searchParams])

  const warehouseTypeOptions = useMemo(() => {
    return Object.entries(warehouseTypes || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [warehouseTypes])

  const projectOptions = useMemo(() => {
    return projects.map((p) => ({
      value: p.project_code,
      label: `${p.project_code} - ${p.project_name}`,
    }))
  }, [projects])

  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')

    if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Warehouse Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="warehouse-management" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit Warehouse' : 'Warehouse Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.name}` : details?.name || 'Warehouse Details'}</h5>
                <small className="text-muted font-monospace">{details?.code}</small>
              </div>
            </div>

            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {can.update && (
                    <AppButton
                      variant="soft-warning"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={() => setIsEditing(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                      Edit Warehouse
                    </AppButton>
                  )}
                  {can.delete && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={deleteModal.show}>
                      <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                      Delete Warehouse
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}>
                      <IconifyIcon icon="solar:history-broken" className="fs-16" />
                      History
                    </AppButton>
                  )}
                </>
              ) : (
                <>
                  <AppButton
                    variant="primary"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap gap-1"
                    onClick={handleSubmitEdit}
                    disabled={submitting || !formData.name?.trim() || !formData.warehouse_type || !formData.project || !formData.address?.trim()}>
                    {submitting ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                    )}
                    <span>Save Changes</span>
                  </AppButton>
                  <AppButton
                    variant="light"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={handleCancelEdit}
                    disabled={submitting}>
                    Cancel
                  </AppButton>
                </>
              )}
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xl={12}>
          <Card className="h-100">
            <CardHeader className="py-2 border-bottom">
              <h6 className="mb-0">Warehouse Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Warehouse Code</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.code || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Warehouse Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Type</span>
                    <span className="text-dark fw-semibold fs-13">{details?.warehouse_type_display || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Project</span>
                    <span className="text-dark fw-semibold fs-13">
                      {details?.project_code ? `${details.project_code} - ${details.project_name || ''}` : '—'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Cost Center</span>
                    <span className="text-dark fw-semibold fs-13">{details?.cost_center_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Address</span>
                    <span className="text-dark fw-semibold fs-13">{details?.address || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Bin Count</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.bin_count ?? 0}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Status</span>
                    <div>
                      <Badge bg={details?.is_active ? 'success' : 'secondary'} className="fw-semibold">
                        {details?.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </Col>
                </Row>
              ) : (
                /* Editable Form Grid */
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Warehouse Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.name}
                          onChange={(e) => handleFormChange('name', e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        label="Warehouse Type"
                        required
                        options={warehouseTypeOptions}
                        value={formData.warehouse_type}
                        onChange={(e) => handleFormChange('warehouse_type', e.target.value)}
                        placeholder="Select Warehouse Type"
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        label="Project"
                        required
                        options={projectOptions}
                        value={formData.project}
                        onChange={(e) => handleFormChange('project', e.target.value)}
                        placeholder="Select Project"
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        label="Cost Center"
                        options={costCenterOptions}
                        value={formData.cost_center}
                        onChange={(e) => handleFormChange('cost_center', e.target.value)}
                        placeholder="Select Cost Center"
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={8} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Address <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={formData.address}
                          onChange={(e) => handleFormChange('address', e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={12}>
                      <Form.Check
                        type="checkbox"
                        id="warehouse-active-checkbox-edit"
                        label="Is Active"
                        checked={formData.is_active}
                        onChange={(e) => handleFormChange('is_active', e.target.checked)}
                      />
                    </Col>
                  </Row>
                </Form>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => warehouseApi.getHistory(warehouseId)}
        modelName={`Warehouse: ${details?.name || ''}`}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleDeleteConfirm}
        title="Delete Warehouse"
        message="Are you sure you want to permanently delete this warehouse?"
        itemName={details?.name}
        submitting={deleting}
        error={deleteError}
      />
    </PageAccessGuard>
  )
}

export default WarehouseDetailsPage
