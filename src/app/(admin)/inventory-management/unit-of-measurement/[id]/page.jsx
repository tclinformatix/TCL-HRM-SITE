'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { uomApi } from '../utils/uomApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/DetailsPageHeader'

const UomDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const uomId = params?.id



  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'unit-of-measurement': ['view', 'update', 'delete', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('unit-of-measurement', 'view'),
      update: hasPermission('unit-of-measurement', 'update'),
      delete: hasPermission('unit-of-measurement', 'delete'),
      auditView: hasPermission('unit-of-measurement', 'audit-view'),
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
    setFormData((prev) => ({ ...prev, [key]: value }))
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
        title="UOM Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="unit-of-measurement" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit UOM' : 'UOM Details'} />

      <DetailsPageHeader
        title={details?.name || 'UOM Details'}
        subTitle={details?.symbol}
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update}
        editLabel="Edit UOM"
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        canDelete={can.delete}
        canHistory={can.auditView}
        onDelete={() => uomApi.delete(uomId)}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => uomApi.getHistory(uomId)}
        historyModelName={`UOM: ${details?.name || ''}`}
        deleteTitle="Delete UOM"
        deleteMessage="Are you sure you want to permanently delete this UOM?"
        deleteItemName={details?.name}
      />

      <Row className="g-3">
        <Col xl={12}>
          <Card className="h-100">
            <CardHeader className="py-2 border-bottom">
              <h6 className="mb-0">UOM Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">UOM Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Symbol</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.symbol || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                    <span className="text-dark fw-semibold fs-13">{details?.company_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Conversions (As From) Count</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.conversions_as_from_count ?? 0}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Conversions (As To) Count</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.conversions_as_to_count ?? 0}</span>
                  </Col>
                </Row>
              ) : (
                /* Editable Form Grid */
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          UOM Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control type="text" value={formData.name} onChange={(e) => handleFormChange('name', e.target.value)} required />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Symbol <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control type="text" value={formData.symbol} onChange={(e) => handleFormChange('symbol', e.target.value)} required />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Company</Form.Label>
                        <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
                      </Form.Group>
                    </Col>
                  </Row>
                </Form>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>


    </PageAccessGuard>
  )
}

export default UomDetailsPage
