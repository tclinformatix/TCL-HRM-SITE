'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner, Badge } from 'react-bootstrap'
import ItemTableSection from '../../item/components/ItemTableSection'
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
import { itemSubcategoryApi } from '../utils/itemSubcategoryApi'
import { showToast } from '@/utils/toast'
import { useItemTableConfig } from '../../item/hooks/useItemTableConfig'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

const ItemSubCategoryDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const subcategoryId = params?.id

  const recordHistory = useModal()
  const deleteModal = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'item-sub-category': ['view', 'update', 'delete', 'audit-view'],
    item: ['create'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('item-sub-category', 'view'),
      update: hasPermission('item-sub-category', 'update'),
      delete: hasPermission('item-sub-category', 'delete'),
      auditView: hasPermission('item-sub-category', 'audit-view'),
      createItem: hasPermission('item', 'create'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Edit form states
  const [formData, setFormData] = useState({
    name: '',
  })

  // Associated items states
  const [items, setItems] = useState([])
  const [itemsLoading, setItemsLoading] = useState(false)
  const [itemSearchText, setItemSearchText] = useState('')
  const [itemPage, setItemPage] = useState(1)
  const [itemPageSize, setItemPageSize] = useState(10)

  const loadDetails = useCallback(async () => {
    if (!subcategoryId) return
    setPageLoading(true)
    try {
      const data = await itemSubcategoryApi.getDetails(subcategoryId)
      setDetails(data)

      // Initialize form data
      setFormData({
        name: data.name || '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load item subcategory details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [subcategoryId])

  const loadRelatedData = useCallback(async () => {
    if (!subcategoryId) return
    const companyId = searchParams.get('company') || details?.company || ''
    if (!companyId) return
    setItemsLoading(true)
    try {
      const itemsList = await itemSubcategoryApi.getItems(companyId, subcategoryId)
      setItems(Array.isArray(itemsList) ? itemsList : itemsList?.results || [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load items.', 'danger')
      }
    } finally {
      setItemsLoading(false)
    }
  }, [subcategoryId, details?.company, searchParams])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  useEffect(() => {
    loadRelatedData()
  }, [loadRelatedData])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item-sub-category?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        name: details.name || '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      showToast('Subcategory name is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        name: formData.name.trim(),
      }

      await itemSubcategoryApi.update(subcategoryId, patchData)
      showToast('Item Subcategory updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update item subcategory.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConfirm = useCallback(async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await itemSubcategoryApi.delete(subcategoryId)
      deleteModal.hide()
      showToast('Item Sub-Category deleted successfully.', 'success')
      const defaultCompany = details?.company || searchParams.get('company') || ''
      router.push(`/inventory-management/item-sub-category?company=${defaultCompany}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }, [subcategoryId, deleteModal, router, details?.company, searchParams])

  // Redirect to Create Item
  const handleCreateItemRedirect = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    const categoryId = details?.category?.id || details?.category || ''
    router.push(`/inventory-management/item?company=${defaultCompany}&category_id=${categoryId}&sub_category_id=${subcategoryId}&create=true`)
  }

  const { columns: rawItemColumns, actions: itemActions } = useItemTableConfig({
    can: { create: false, delete: false, auditView: false },
    onView: (row) => {
      const defaultCompany = details?.company || searchParams.get('company') || ''
      router.push(`/inventory-management/item/${row.id}?company=${defaultCompany}`)
    },
  })

  const itemColumns = useMemo(
    () => rawItemColumns.filter((col) => col.key !== 'checkbox' && col.key !== 'category_name'),
    [rawItemColumns],
  )

  const filteredItems = useMemo(() => {
    if (!itemSearchText) return items
    const query = itemSearchText.toLowerCase()
    return items.filter(
      (item) =>
        item.name?.toLowerCase().includes(query) ||
        item.sku?.toLowerCase().includes(query) ||
        item.brand?.toLowerCase().includes(query) ||
        item.manufacturer?.toLowerCase().includes(query),
    )
  }, [items, itemSearchText])

  const paginatedItems = useMemo(() => {
    const start = (itemPage - 1) * itemPageSize
    return filteredItems.slice(start, start + itemPageSize)
  }, [filteredItems, itemPage, itemPageSize])

  const itemPagination = useMemo(
    () => ({
      page: itemPage,
      pageSize: itemPageSize,
      totalCount: filteredItems.length,
      totalPages: Math.ceil(filteredItems.length / itemPageSize),
    }),
    [itemPage, itemPageSize, filteredItems.length],
  )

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
        title="Item Subcategory Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="item-sub-category" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit Item Subcategory' : 'Item Subcategory Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} className="" />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.name}` : details?.name || 'Item Subcategory'}</h5>
                <small className="text-muted font-monospace">{details?.category_code}</small>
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
                      Edit Subcategory
                    </AppButton>
                  )}
                  {can.delete && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={deleteModal.show}>
                      <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                      Delete Subcategory
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}>
                      <IconifyIcon icon="solar:history-broken" className="fs-16" />
                      View History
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
              <h6 className="mb-0">Subcategory Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Subcategory Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Code</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.code || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Code</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.category_code || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.category_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                    <span className="text-dark fw-semibold fs-13">{details?.company_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Items Count</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.items_count ?? 0}</span>
                  </Col>
                </Row>
              ) : (
                /* Editable Form Grid */
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Subcategory Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control type="text" value={formData.name} onChange={(e) => handleFormChange('name', e.target.value)} required />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Subcategory Code</Form.Label>
                        <Form.Control type="text" value={details?.code || ''} disabled className="bg-light font-monospace" />
                      </Form.Group>
                    </Col>

                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Category</Form.Label>
                        <Form.Control type="text" value={details?.category_name ? `${details.category_name} (${details.category_code})` : ''} disabled className="bg-light" />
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

      {!isEditing && (
        <Row className="g-3 mt-1">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div className="d-flex align-items-center gap-2">
                <h6 className="mb-0">Associated Items</h6>
                <span className="badge bg-light text-dark border-light-subtle rounded-pill font-monospace">
                  {items.length}
                </span>
              </div>
              {can.createItem && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  className="d-inline-flex align-items-center gap-1"
                  onClick={handleCreateItemRedirect}>
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-14" />
                  <span>Create Item</span>
                </AppButton>
              )}
            </div>
            <ItemTableSection
              data={paginatedItems}
              columns={itemColumns}
              actions={itemActions}
              pagination={itemPagination}
              tableLoading={itemsLoading}
              searchText={itemSearchText}
              onSearchChange={setItemSearchText}
              pageSize={itemPageSize}
              onPageSizeChange={(size) => {
                setItemPageSize(size)
                setItemPage(1)
              }}
              onPageChange={setItemPage}
              company={details?.company || searchParams.get('company') || '1'}
              onRowClick={(row) => router.push(`/inventory-management/item/${row.id}?company=${details?.company || searchParams.get('company') || ''}`)}
            />
          </Col>
        </Row>
      )}

      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => itemSubcategoryApi.getHistory(subcategoryId)}
        modelName={`Item Subcategory: ${details?.name || ''}`}
      />

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleDeleteConfirm}
        title="Delete Item Sub-Category"
        message="Are you sure you want to permanently delete this item sub-category?"
        itemName={details?.name}
        submitting={deleting}
        error={deleteError}
      />
    </PageAccessGuard>
  )
}

export default ItemSubCategoryDetailsPage
