'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { itemSubcategoryApi } from '../utils/itemSubcategoryApi'
import { showToast } from '@/utils/toast'
import { useItemTableConfig } from '../../item/hooks/useItemTableConfig'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

const ItemSubCategoryDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const subcategoryId = params?.id



  const { loading: subcategoryPermissionsLoading, can: subcategoryCan } = useModulePermissions('item-sub-category', [
    'view', 'update', 'delete', 'audit-view'
  ])
  const { loading: itemPermissionsLoading, can: itemCan } = useModulePermissions('item', ['create'])

  const permissionsLoading = subcategoryPermissionsLoading || itemPermissionsLoading

  const can = useMemo(
    () => ({
      ...subcategoryCan,
      createItem: itemCan.create,
    }),
    [subcategoryCan, itemCan],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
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
    const from = searchParams.get('from')
    const sourceId = searchParams.get('source_id')
    if (from === 'item') {
      router.push(`/inventory-management/item?company=${defaultCompany}`)
    } else if (from === 'item-category' && sourceId) {
      router.push(`/inventory-management/item-category/${sourceId}?company=${defaultCompany}`)
    } else {
      router.push(`/inventory-management/item-sub-category?company=${defaultCompany}`)
    }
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

  const handleDeleteSuccess = useCallback(() => {
    showToast('Item Sub-Category deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item-sub-category?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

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
      router.push(`/inventory-management/item/${row.id}?company=${defaultCompany}&from=item-sub-category&source_id=${subcategoryId}`)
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

  return (
    <PageAccessGuard featureName="item-sub-category" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Item Subcategory Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Item Subcategory' : 'Item Subcategory Details'} />

      <DetailsPageHeader
        record={details}
        can={can}
        api={itemSubcategoryApi}
        modelName="Item Subcategory"
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        onDeleteSuccess={handleDeleteSuccess}
      />

      <DetailsCard
        title="Subcategory Specifications"
        isEditing={isEditing}
        editContent={
          <Form onSubmit={handleSubmitEdit}>
            <Row className="g-3">
              <DetailsFormField
                label="Subcategory Name"
                required
                xl={4}
                lg={6}
                sm={12}
                type="text"
                value={formData.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
              />

              <DetailsFormField label="Subcategory Code" xl={4} lg={6} sm={12}>
                <Form.Control type="text" value={details?.code || ''} disabled className="bg-light font-monospace" />
              </DetailsFormField>

              <DetailsFormField label="Category" xl={4} lg={6} sm={12}>
                <Form.Control type="text" value={details?.category_name ? `${details.category_name} (${details.category_code})` : ''} disabled className="bg-light" />
              </DetailsFormField>

              <DetailsFormField label="Company" xl={4} lg={6} sm={12}>
                <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
              </DetailsFormField>
            </Row>
          </Form>
        }
      >
        <DetailsField label="Subcategory Name" value={details?.name} />
        <DetailsField label="Code" value={details?.code} fontMonospace />
        <DetailsField label="Category Name" value={details?.category_name} />
        <DetailsField label="Category Code" value={details?.category_code} fontMonospace>
          {details?.category_code ? (
            <a
              href={`/inventory-management/item-category/${details?.category}?from=item-sub-category`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary fw-semibold font-monospace fs-13 t cursor-pointer"
              title="Click to view Category Details"
            >
              {details?.category_code}
            </a>
          ) : ('—')}
        </DetailsField>
        <DetailsField label="Company" value={details?.company_name} />
        <DetailsField label="Items Count" value={details?.items_count ?? 0} fontMonospace />
      </DetailsCard>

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
            </div>
            <SmartTableSection
              data={paginatedItems}
              columns={itemColumns}
              actions={itemActions}
              searchPlaceholder="search by name, sku..."
              pagination={{
                currentPage: itemPagination.page,
                totalPage: itemPagination.totalPages,
                totalRecords: itemPagination.totalCount,
              }}
              tableLoading={itemsLoading}
              searchText={itemSearchText}
              onSearchChange={setItemSearchText}
              searchActions={can.createItem && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  onClick={handleCreateItemRedirect}>
                  Create Item
                </AppButton>
              )}
              pageSize={itemPageSize}
              onPageSizeChange={(size) => {
                setItemPageSize(size)
                setItemPage(1)
              }}
              onPageChange={setItemPage}
              company={details?.company || searchParams.get('company') || '1'}
              onRowClick={(row) => router.push(`/inventory-management/item/${row.id}?company=${details?.company || searchParams.get('company') || ''}&from=item-sub-category&source_id=${subcategoryId}`)}
              emptyText="No Items Found."
              selectCompanyText="Select A Company To Load Items."
            />
          </Col>
        </Row>
      )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ItemSubCategoryDetailsPage
