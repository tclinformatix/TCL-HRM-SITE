'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { uomApi } from '../utils/uomApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

const UomDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const uomId = params?.id



  const { loading: permissionsLoading, can } = useModulePermissions('unit-of-measurement', [
    'view', 'update', 'delete', 'audit-view'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)


  // Edit form states
  const [formData, setFormData] = useState({
    name: '',
    symbol: '',
  })

  const loadDetails = useCallback(async () => {
    if (!uomId) return
    setPageLoading(true)
    try {
      const data = await uomApi.getDetails(uomId)
      setDetails(data)

      // Initialize form data
      setFormData({
        name: data.name || '',
        symbol: data.symbol || '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load UOM details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [uomId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/unit-of-measurement?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({
 ...prev,
[key]: value 
}))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        name: details.name || '',
        symbol: details.symbol || '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.symbol.trim()) {
      showToast('Name and Symbol are required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        name: formData.name.trim(),
        symbol: formData.symbol.trim(),
      }

      await uomApi.update(uomId, patchData)
      showToast('UOM updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update UOM.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSuccess = useCallback(() => {
    showToast('UOM deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/unit-of-measurement?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  return (
    <PageAccessGuard featureName="unit-of-measurement" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="UOM Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit UOM' : 'UOM Details'} />

      <DetailsPageHeader
        record={details}
        can={can}
        api={uomApi}
        modelName="UOM"
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        onDeleteSuccess={handleDeleteSuccess}
      />

      <DetailsCard
        title="UOM Specifications"
        isEditing={isEditing}
        editContent={
          <Form onSubmit={handleSubmitEdit}>
            <Row className="g-3">
              <DetailsFormField
                label="UOM Name"
                required
                xl={4}
                lg={6}
                sm={12}
                type="text"
                value={formData.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
              />

              <DetailsFormField
                label="Symbol"
                required
                xl={4}
                lg={6}
                sm={12}
                type="text"
                value={formData.symbol}
                onChange={(e) => handleFormChange('symbol', e.target.value)}
              />

              <DetailsFormField label="Company" xl={4} lg={6} sm={12}>
                <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
              </DetailsFormField>
            </Row>
          </Form>
        }
      >
        <DetailsField label="UOM Name" value={details?.name} />
        <DetailsField label="Symbol" value={details?.symbol} fontMonospace />
        <DetailsField label="Company" value={details?.company_name} />
        <DetailsField label="Conversions (As From) Count" value={details?.conversions_as_from_count ?? 0} fontMonospace />
        <DetailsField label="Conversions (As To) Count" value={details?.conversions_as_to_count ?? 0} fontMonospace />
      </DetailsCard>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default UomDetailsPage
