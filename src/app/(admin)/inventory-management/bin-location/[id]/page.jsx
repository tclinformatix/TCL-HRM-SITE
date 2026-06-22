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
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { binLocationApi } from '../utils/binLocationApi'
import { showToast } from '@/utils/toast'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

const BinLocationDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const binId = params?.id

  const recordHistory = useModal()
  const deleteModal = useModal()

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
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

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

  const handleDeleteConfirm = useCallback(async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await binLocationApi.delete(binId)
      deleteModal.hide()
      showToast('Bin Location deleted successfully.', 'success')
      const defaultCompany = details?.company || searchParams.get('company') || ''
      router.push(`/inventory-management/bin-location?company=${defaultCompany}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }, [binId, deleteModal, router, details?.company, searchParams])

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

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.name}` : details?.name || 'Bin Location Details'}</h5>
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
                      Edit Bin Location
                    </AppButton>
                  )}
                  {can.delete && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={deleteModal.show}>
                      <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                      Delete Bin Location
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
                    disabled={submitting}>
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
              <h6 className="mb-0">Bin Location Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Bin Location Code</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.code || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Bin Location Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Warehouse</span>
                    <span className="text-dark fw-semibold fs-13">
                      {details?.warehouse_code ? `${details.warehouse_code} - ${details.warehouse_name || ''}` : '—'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Warehouse Type</span>
                    <span className="text-dark fw-semibold fs-13">{details?.warehouse_type_display || '—'}</span>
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
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => binLocationApi.getHistory(binId)}
        modelName={`Bin Location: ${details?.name || ''}`}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleDeleteConfirm}
        title="Delete Bin Location"
        message="Are you sure you want to permanently delete this bin location?"
        itemName={details?.name}
        submitting={deleting}
        error={deleteError}
      />
    </PageAccessGuard>
  )
}

export default BinLocationDetailsPage
