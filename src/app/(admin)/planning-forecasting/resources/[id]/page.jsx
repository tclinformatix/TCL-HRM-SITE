'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, Col, Form, Row } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { ceilTo3Decimals } from '@/utils/numberFormatter'
import { resourceApi } from '../utils/resourceApi'
import ResourceTabsSection from './components/ResourceTabsSection'

const capitalize = (str) => {
  if (!str) return ''
  return str.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

const ResourceDetailPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const resourceId = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('resource-planning')

  const [resource, setResource] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    resource_type: 'machine',
    status: 'active',
    capacity_per_day: '',
    is_consumable: false,
  })

  const loadResource = useCallback(async () => {
    setLoading(true)
    setApiError(null)
    try {
      const d = await resourceApi.get(resourceId)
      const res = d?.data || d
      setResource(res)
      setFormData({
        name: res.name || '',
        code: res.code || '',
        resource_type: res.resource_type || 'machine',
        status: res.status || 'active',
        capacity_per_day: res.capacity_per_day !== null && res.capacity_per_day !== undefined
          ? ceilTo3Decimals(res.capacity_per_day).toFixed(3)
          : '',
        is_consumable: res.is_consumable ?? false,
      })
    }
    catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load resource.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [resourceId])

  useEffect(() => {
    loadResource()
  }, [loadResource])

  const companyId = resource?.company || searchParams.get('company_id') || ''

  // Fetch Lookups (Utils) using useModuleUtils
  const {
    resource_type = {},
    status: statusMap = {},
  } = useModuleUtils(
    resourceApi.utils,
    {
      resource_type: { default: {}, deps: [companyId] },
      status: { default: {}, deps: [companyId] },
    },
    {
      companyId,
      setSelectedCompany: () => {},
      urlKey: 'company_id',
      skipMount: true,
    }
  )

  const resourceTypeOptions = useOpt(resource_type)
  const statusOptions = useOpt(statusMap)

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (resource) {
      setFormData({
        name: resource.name || '',
        code: resource.code || '',
        resource_type: resource.resource_type || 'machine',
        status: resource.status || 'active',
        capacity_per_day: resource.capacity_per_day !== null && resource.capacity_per_day !== undefined
          ? ceilTo3Decimals(resource.capacity_per_day).toFixed(3)
          : '',
        is_consumable: resource.is_consumable ?? false,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!formData.name?.trim()) {
      showToast('Name is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const body = {
        resource_type: formData.resource_type,
        name: formData.name.trim(),
        code: formData.code || undefined,
        status: formData.status,
        capacity_per_day: formData.capacity_per_day === '' ? null : ceilTo3Decimals(formData.capacity_per_day),
        is_consumable: !!formData.is_consumable,
      }
      await resourceApi.update(resourceId, body)
      showToast('Resource updated successfully.', 'success')
      setIsEditing(false)
      await loadResource()
    } catch (err) {
      showToast(err.message || 'Failed to update resource.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSuccess = () => {
    router.push(`/planning-forecasting/resources${companyId ? `?company_id=${companyId}` : ''}`)
  }

  const handleBack = () => {
    router.push(`/planning-forecasting/resources${companyId ? `?company_id=${companyId}` : ''}`)
  }

  return (
    <PageAccessGuard featureName="resource-planning" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Resource Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Resource...'}
      >
        <PageTitle title={resource?.name || 'Resource Details'} />
        <DetailsPageHeader
          record={resource}
          can={can}
          api={resourceApi}
          modelName="Resource"
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          onDelete={() => resourceApi.remove(resourceId)}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => resourceApi.history(resourceId)}
          canUpdate={can.update}
          canDelete={can.delete}
        />

        <DetailsCard
          title="Resource Specifications"
          isEditing={isEditing}
          editContent={
            <Form onSubmit={handleSubmitEdit}>
              <Row className="g-3">
                <DetailsFormField
                  label="Resource Name"
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                />
                <DetailsFormField
                  label="Resource Type"
                  required
                  type="select"
                  value={formData.resource_type}
                  onChange={(e) => handleFormChange('resource_type', e.target.value)}
                  options={resourceTypeOptions}
                />
                <DetailsFormField
                  label="Resource Code"
                  type="text"
                  value={formData.code}
                  onChange={(e) => handleFormChange('code', e.target.value)}
                />
                <DetailsFormField
                  label="Status"
                  required
                  type="select"
                  value={formData.status}
                  onChange={(e) => handleFormChange('status', e.target.value)}
                  options={statusOptions}
                />
                <DetailsFormField
                  label="Capacity / day (Hours)"
                  type="number"
                  step="0.001"
                  value={formData.capacity_per_day}
                  onChange={(e) => handleFormChange('capacity_per_day', e.target.value)}
                />
                <DetailsFormField label="" xl={3} lg={4} sm={6}>
                  <Form.Group className="d-flex align-items-center h-100 pt-3">
                    <Form.Check
                      type="switch"
                      id="res-consumable-switch"
                      label="Consumable"
                      checked={!!formData.is_consumable}
                      onChange={(e) => handleFormChange('is_consumable', e.target.checked)}
                    />
                  </Form.Group>
                </DetailsFormField>
              </Row>
            </Form>
          }
        >
          <DetailsField label="Resource Name" value={resource?.name} />
          <DetailsField label="Resource Type" value={resource?.resource_type} className="text-capitalize" />
          <DetailsField label="Resource Code" value={resource?.code || '—'} fontMonospace />
          <DetailsField label="Status" xl={3} lg={4} sm={6}>
            <StatusBadge value={resource?.status} />
          </DetailsField>
          <DetailsField label="Capacity / day" value={resource?.capacity_per_day != null ? `${ceilTo3Decimals(resource.capacity_per_day).toFixed(3)} h/day` : '—'} fontMonospace />
          <DetailsField label="Employee" value={resource?.employee_name || resource?.employee?.employee_full_name || '—'} />
          <DetailsField label="Consumable" value={resource?.is_consumable ? 'Yes' : 'No'} />
          <DetailsField label="Reference Source" value={resource?.reference_source ? capitalize(resource.reference_source) : '—'} />
          <DetailsField label="Reference ID" value={resource?.reference_id || '—'} fontMonospace />
          <DetailsField label="Unit of Measure" value={resource?.unit_of_measure?.name || resource?.unit_of_measure_name || resource?.unit_of_measure || '—'} />
          <DetailsField label="Default Calendar" value={resource?.default_calendar?.name || resource?.default_calendar_name || resource?.default_calendar || '—'} />
          <DetailsField label="Home Location" value={resource?.home_location_ref?.name || resource?.home_location_ref || '—'} />
          <DetailsField label="Department" value={resource?.department_ref?.department_name || resource?.department_ref?.name || resource?.department_ref || '—'} />
          <DetailsField label="Created At" value={formatDate(resource?.created_at) || '—'} />
          <DetailsField label="Updated At" value={formatDate(resource?.updated_at) || '—'} />
        </DetailsCard>

        {!isEditing && (
          <ResourceTabsSection resource={resource} can={can} />
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ResourceDetailPage
