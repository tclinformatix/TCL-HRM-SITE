'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { binLocationApi } from '../utils/binLocationApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'

const BinLocationDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const binId = params?.id



  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'bin-location': ['view', 'update', 'delete', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('bin-location', 'view'),
      update: hasPermission('bin-location', 'update'),
      delete: hasPermission('bin-location', 'delete'),
      auditView: hasPermission('bin-location', 'audit-view'),
    }),
    [hasPermission],
  )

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
        title="Bin Location Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="bin-location" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit Bin Location' : 'Bin Location Details'} />

      <DetailsPageHeader
        title={details?.name || 'Bin Location Details'}
        subTitle={details?.code}
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update}
        editLabel="Edit Bin Location"
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        canDelete={can.delete}
        canHistory={can.auditView}
        onDelete={() => binLocationApi.delete(binId)}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => binLocationApi.getHistory(binId)}
        historyModelName={`Bin Location: ${details?.name || ''}`}
        deleteTitle="Delete Bin Location"
        deleteMessage="Are you sure you want to permanently delete this bin location?"
        deleteItemName={details?.name}
      />

      <DetailsCard
        title="Bin Location Specifications"
        isEditing={isEditing}
        editContent={
          <Form onSubmit={handleSubmitEdit}>
            <Row className="g-3">
              <Col xl={6} lg={6} sm={12}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">
                    Bin Location Name <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleFormChange('name', e.target.value)}
                    required
                  />
                </Form.Group>
              </Col>

              <Col xl={6} lg={6} sm={12}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Warehouse</Form.Label>
                  <Form.Control
                    type="text"
                    value={details?.warehouse_name ? `${details.warehouse_code || ''} - ${details.warehouse_name}` : ''}
                    disabled
                    className="bg-light"
                  />
                </Form.Group>
              </Col>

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
        <DetailsField
          label="Warehouse"
          value={details?.warehouse_code ? `${details.warehouse_code} - ${details.warehouse_name || ''}` : '—'}
        />
        <DetailsField label="Warehouse Type" value={details?.warehouse_type_display} />
        <DetailsField label="Status" xl={3} lg={4} sm={6}>
          <Badge bg={details?.is_active ? 'success' : 'secondary'} className="fw-semibold">
            {details?.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </DetailsField>
      </DetailsCard>


    </PageAccessGuard>
  )
}

export default BinLocationDetailsPage
