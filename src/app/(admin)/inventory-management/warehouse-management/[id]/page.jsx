'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import { warehouseApi } from '../utils/warehouseApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import WarehouseBinLocationsSection from './components/WarehouseBinLocationsSection'
import WarehouseDetailDashboard from './components/WarehouseDetailDashboard'
import StatusBadge from '@/components/ui/StatusBadge'

const WarehouseDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const warehouseId = params?.id



  const { loading: permissionsLoading, can } = useModulePermissions('warehouse-management', [
    'view', 'update', 'delete', 'audit-view'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)


  // Options arrays for edit dropdowns
  const [warehouseTypes, setWarehouseTypes] = useState({})
  const [optionsCompany, setOptionsCompany] = useState('')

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
      const utils = await warehouseApi.getUtils({ static: 'true' })
      setWarehouseTypes(utils?.warehouse_types || {})
      setOptionsCompany(companyId)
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
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }))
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

  const handleDeleteSuccess = useCallback(() => {
    showToast('Warehouse deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/warehouse-management?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  const warehouseTypeOptions = useMemo(() => {
    return Object.entries(warehouseTypes || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [warehouseTypes])

  // Paginated, server-searchable pickers (MetadataBuilder keys of warehouse/utils)
  const projectField = useUtilsOptions(warehouseApi.getUtils, 'projects', {
    params: { company_id: optionsCompany },
    enabled: !!optionsCompany,
    valueKey: 'project_code',
    labelKey: (p) => `${p.project_code} - ${p.project_name}`,
    searchParam: 'project_search',
  })
  const costCenterField = useUtilsOptions(warehouseApi.getUtils, 'cost_centers', {
    params: { company_id: optionsCompany },
    enabled: !!optionsCompany,
    labelKey: 'cost_center_name',
    searchParam: 'cost_center_search',
  })
  const projectOptions = projectField.options
  const costCenterOptions = costCenterField.options

  return (
    <PageAccessGuard featureName="warehouse-management" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Warehouse Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Warehouse' : 'Warehouse Details'} />

        <DetailsPageHeader
          record={details}
          can={can}
          api={warehouseApi}
          modelName="Warehouse"
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          saveDisabled={!formData.name?.trim() || !formData.warehouse_type || !formData.project || !formData.address?.trim()}
          onDeleteSuccess={handleDeleteSuccess}
        />

        {!isEditing && (
          <WarehouseDetailDashboard
            company={details?.company || searchParams.get('company') || ''}
            warehouseId={warehouseId}
          />
        )}

        <DetailsCard
          title="Warehouse Specifications"
          isEditing={isEditing}
          editContent={
            <Form onSubmit={handleSubmitEdit}>
              <Row className="g-3">
                <DetailsFormField
                  label="Warehouse Name"
                  required
                  xl={4}
                  lg={6}
                  sm={12}
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                />

                <DetailsFormField label="Warehouse Type" required xl={4} lg={6} sm={12}>
                  <UniversalSearchableDropdown
                    options={warehouseTypeOptions}
                    value={formData.warehouse_type}
                    onChange={(e) => handleFormChange('warehouse_type', e.target.value)}
                    placeholder="Select Warehouse Type"
                    showIcon={false}
                  />
                </DetailsFormField>

                <DetailsFormField label="Project" required xl={4} lg={6} sm={12}>
                  <UniversalSearchableDropdown
                    {...projectField.dropdownProps}
                    options={projectOptions}
                    initialLabel={details?.project_code ? `${details.project_code} - ${details.project_name}` : null}
                    value={formData.project}
                    onChange={(e) => handleFormChange('project', e.target.value)}
                    placeholder="Select Project"
                    showIcon={false}
                  />
                </DetailsFormField>

                <DetailsFormField label="Cost Center" xl={4} lg={6} sm={12}>
                  <UniversalSearchableDropdown
                    {...costCenterField.dropdownProps}
                    options={costCenterOptions}
                    initialLabel={details?.cost_center_name || null}
                    value={formData.cost_center}
                    onChange={(e) => handleFormChange('cost_center', e.target.value)}
                    placeholder="Select Cost Center"
                    showIcon={false}
                  />
                </DetailsFormField>

                <DetailsFormField
                  label="Address"
                  required
                  xl={8}
                  lg={6}
                  sm={12}
                  as="textarea"
                  rows={2}
                  value={formData.address}
                  onChange={(e) => handleFormChange('address', e.target.value)}
                />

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
          }
        >
          <DetailsField label="Warehouse Code" value={details?.code} fontMonospace />
          <DetailsField label="Warehouse Name" value={details?.name} />
          <DetailsField label="Type" value={details?.warehouse_type_display} />
          <DetailsField label="Project">
            <a
              href={`/project-management/project/${details?.project_code}`}
              target="_blank"
              rel="noopener noreferrer"
              className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
              style={{ whiteSpace: 'normal' }}
              title="Click to view Project Details"
            >
              {details?.project_name || ''}
              <span className="font-monospace text-primary">{details?.project_code || '—'}</span>
            </a>
          </DetailsField>
          <DetailsField label="Cost Center" value={details?.cost_center_name} />
          <DetailsField label="Address" value={details?.address} />
          <DetailsField label="Bin Count" value={details?.bin_count ?? 0} fontMonospace />
          <DetailsField label="Status" xl={3} lg={4} sm={6}>
            <StatusBadge value={details?.is_active ? 'Active' : 'Inactive'} />
          </DetailsField>
        </DetailsCard>

        <WarehouseBinLocationsSection
          warehouseId={warehouseId}
          companyId={details?.company || searchParams.get('company') || ''}
          warehouseCode={details?.code || ''}
          warehouseName={details?.name || ''}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default WarehouseDetailsPage
