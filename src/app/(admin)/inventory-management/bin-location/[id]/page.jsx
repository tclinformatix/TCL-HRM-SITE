'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { binLocationApi } from '../utils/binLocationApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

const BinLocationDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const binId = params?.id



  const { loading: permissionsLoading, can } = useModulePermissions('bin-location', [
    'view', 'update', 'delete', 'audit-view'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)


  // Edit form states
  const [formData, setFormData] = useState({
    name: '',
    is_active: true,
  })

  const loadDetails = useCallback(async () => {
    if (!binId) return
    setPageLoading(true)
    try {
      const data = await binLocationApi.getDetails(binId)
      setDetails(data)

      // Initialize form data
      setFormData({
        name: data.name || '',
        is_active: !!data.is_active,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load bin location details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [binId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/bin-location?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        name: details.name || '',
        is_active: !!details.is_active,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      showToast('Bin location name is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        name: formData.name.trim(),
        is_active: formData.is_active,
      }

      await binLocationApi.update(binId, patchData)
      showToast('Bin Location updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update bin location.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSuccess = useCallback(() => {
    showToast('Bin Location deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/bin-location?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  return (
    <PageAccessGuard featureName="bin-location" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Bin Location Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Bin Location' : 'Bin Location Details'} />

        <DetailsPageHeader
          record={details}
          can={can}
          api={binLocationApi}
          modelName="Bin Location"
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          onDeleteSuccess={handleDeleteSuccess}
        />

        <DetailsCard
          title="Bin Location Specifications"
          isEditing={isEditing}
          editContent={
            <Form onSubmit={handleSubmitEdit}>
              <Row className="g-3">
                <DetailsFormField
                  label="Bin Location Name"
                  required
                  xl={6}
                  lg={6}
                  sm={12}
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                />

                <DetailsFormField label="Warehouse" xl={6} lg={6} sm={12}>
                  <Form.Control
                    type="text"
                    value={details?.warehouse_name ? `${details.warehouse_code || ''} - ${details.warehouse_name}` : ''}
                    disabled
                    className="bg-light"
                  />
                </DetailsFormField>

                <Col xl={12}>
                  <Form.Check
                    type="checkbox"
                    id="bin-active-checkbox-edit"
                    label="Is Active"
                    checked={formData.is_active}
                    onChange={(e) => handleFormChange('is_active', e.target.checked)}
                  />
                </Col>
              </Row>
            </Form>
          }
        >
          <DetailsField label="Bin Location Code" value={details?.code} fontMonospace />
          <DetailsField label="Bin Location Name" value={details?.name} />
          <DetailsField label="Warehouse">
            <a
              href={`/inventory-management/warehouse-management/${details?.warehouse}?company=${details?.company || searchParams.get('company')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
              style={{ whiteSpace: 'normal' }}
              title="Click to view Warehouse Details"
            >
              {details?.warehouse_name || ''}
              <span className="font-monospace text-primary">{details?.warehouse_code ? `${details.warehouse_code}` : '—'}</span>
            </a>
          </DetailsField>
          <DetailsField label="Warehouse Type" value={details?.warehouse_type_display} />
          <DetailsField label="Status" xl={3} lg={4} sm={6}>
            <Badge bg={details?.is_active ? 'success' : 'secondary'} className="fw-semibold">
              {details?.is_active ? 'Active' : 'Inactive'}
            </Badge>
          </DetailsField>
        </DetailsCard>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default BinLocationDetailsPage
