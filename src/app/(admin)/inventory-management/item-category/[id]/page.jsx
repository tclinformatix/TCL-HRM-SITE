'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import ItemSubCategoryTableSection from '../../item-sub-category/components/ItemSubCategoryTableSection'
import ItemTableSection from '../../item/components/ItemTableSection'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemCategoryApi } from '../utils/itemCategoryApi'
import { showToast } from '@/utils/toast'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'

const ItemCategoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const categoryId = params?.id

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'item-category': ['view', 'update', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('item-category', 'view'),
      update: hasPermission('item-category', 'update'),
      auditView: hasPermission('item-category', 'audit-view'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Related data states
  const [subcategories, setSubcategories] = useState([])
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(false)
  const [items, setItems] = useState([])
  const [itemsLoading, setItemsLoading] = useState(false)

  // Search & pagination states
  const [subSearchText, setSubSearchText] = useState('')
  const [subPage, setSubPage] = useState(1)
  const [subPageSize, setSubPageSize] = useState(10)

  const [itemSearchText, setItemSearchText] = useState('')
  const [itemPage, setItemPage] = useState(1)
  const [itemPageSize, setItemPageSize] = useState(10)

  // Options states
  const [parentCategoryOptions, setParentCategoryOptions] = useState([])
  const [valuationMethodOptions, setValuationMethodOptions] = useState([])
  const [accountOptions, setAccountOptions] = useState([])

  // Edit form states
  const [formData, setFormData] = useState({
    name: '',
    parent: '',
    valuation_method: '',
    inventory_account: '',
    cogs_account: '',
    adjustment_account: '',
    is_active: true,
    category_priority: 0,
  })

  const loadDetails = useCallback(async () => {
    if (!categoryId) return
    setPageLoading(true)
    try {
      const data = await itemCategoryApi.getDetails(categoryId)
      setDetails(data)

      // Initialize form data
      setFormData({
        name: data.name || '',
        parent: data.parent || '',
        valuation_method: data.valuation_method || '',
        inventory_account: data.inventory_account || '',
        cogs_account: data.cogs_account || '',
        adjustment_account: data.adjustment_account || '',
        is_active: data.is_active ?? true,
        category_priority: data.category_priority ?? 0,
      })

      // Fetch options using the category's company ID
      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        const utils = await itemCategoryApi.getUtils(companyId)
        // Filter out this category itself from the parents dropdown to prevent circular dependencies
        const filteredCategories = (utils?.item_categories || []).filter((cat) => String(cat.id) !== String(categoryId))
        setParentCategoryOptions(filteredCategories)

        if (utils?.valuation_method) {
          const methods = Object.entries(utils.valuation_method).map(([value, label]) => ({
            value,
            label,
          }))
          setValuationMethodOptions(methods)
        } else {
          setValuationMethodOptions([])
        }

        setAccountOptions(Array.isArray(utils?.accounts) ? utils.accounts : [])
      }
    } catch (err) {
      showToast(err.message || 'Failed to load item category details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [categoryId, searchParams])

  const loadRelatedData = useCallback(async () => {
    if (!categoryId) return
    const companyId = searchParams.get('company') || details?.company || ''
    if (!companyId) return
    setSubcategoriesLoading(true)
    setItemsLoading(true)
    try {
      const subcats = await itemCategoryApi.getSubCategories(companyId, categoryId)
      setSubcategories(Array.isArray(subcats) ? subcats : subcats?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load subcategories.', 'danger')
    } finally {
      setSubcategoriesLoading(false)
    }

    try {
      const itemsList = await itemCategoryApi.getItems(companyId, categoryId)
      setItems(Array.isArray(itemsList) ? itemsList : itemsList?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load items.', 'danger')
    } finally {
      setItemsLoading(false)
    }
  }, [categoryId, details?.company, searchParams])

  useEffect(() => {
    loadDetails()
    loadRelatedData()
  }, [loadDetails, loadRelatedData])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item-category?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        name: details.name || '',
        parent: details.parent || '',
        valuation_method: details.valuation_method || '',
        inventory_account: details.inventory_account || '',
        cogs_account: details.cogs_account || '',
        adjustment_account: details.adjustment_account || '',
        is_active: details.is_active ?? true,
        category_priority: details.category_priority ?? 0,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.valuation_method) {
      showToast('Name and Valuation Method are required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        name: formData.name.trim(),
        parent: formData.parent ? formData.parent : null,
        valuation_method: formData.valuation_method,
        inventory_account: formData.inventory_account ? formData.inventory_account : null,
        cogs_account: formData.cogs_account ? formData.cogs_account : null,
        adjustment_account: formData.adjustment_account ? formData.adjustment_account : null,
        is_active: formData.is_active,
        category_priority: Number(formData.category_priority) || 0,
      }

      await itemCategoryApi.update(categoryId, patchData)
      showToast('Item Category updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update item category.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Option arrays for selectors
  const parentOptions = useOpt(parentCategoryOptions, 'id', 'name')
  const valuationOptions = useOpt(valuationMethodOptions, 'value', 'label')
  const accountOptionsList = useOpt(accountOptions, 'id', (acc) => `${acc.name} (${acc.code})`)

  const filteredSubcategories = useMemo(() => {
    return subcategories.filter((sub) =>
      !subSearchText || sub.name?.toLowerCase().includes(subSearchText.toLowerCase())
    )
  }, [subcategories, subSearchText])

  const subPagination = useMemo(() => ({
    currentPage: subPage,
    totalPage: Math.ceil(filteredSubcategories.length / subPageSize) || 1,
    totalRecords: filteredSubcategories.length,
  }), [filteredSubcategories.length, subPage, subPageSize])

  const paginatedSubcategories = useMemo(() => {
    const start = (subPage - 1) * subPageSize
    return filteredSubcategories.slice(start, start + subPageSize)
  }, [filteredSubcategories, subPage, subPageSize])

  const filteredItems = useMemo(() => {
    return items.filter((item) =>
      !itemSearchText ||
      item.name?.toLowerCase().includes(itemSearchText.toLowerCase()) ||
      item.sku?.toLowerCase().includes(itemSearchText.toLowerCase())
    )
  }, [items, itemSearchText])

  const itemPagination = useMemo(() => ({
    currentPage: itemPage,
    totalPage: Math.ceil(filteredItems.length / itemPageSize) || 1,
    totalRecords: filteredItems.length,
  }), [filteredItems.length, itemPage, itemPageSize])

  const paginatedItems = useMemo(() => {
    const start = (itemPage - 1) * itemPageSize
    return filteredItems.slice(start, start + itemPageSize)
  }, [filteredItems, itemPage, itemPageSize])

  // Redirect to Create Subcategory
  const handleCreateSubCategoryRedirect = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item-sub-category?company=${defaultCompany}&category_id=${categoryId}&create=true`)
  }

  // Redirect to Create Item
  const handleCreateItemRedirect = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item?company=${defaultCompany}&category_id=${categoryId}&create=true`)
  }

  const subCategoryColumns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Subcategory Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div className="text-wrap fw-semibold text-dark fs-13" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
        width: 200,
        render: (value) => (
          <div className="text-wrap fs-12 text-muted" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
            {value || '—'}
          </div>
        ),
      },
    ],
    [],
  )

  const subCategoryActions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: (row) => {
          const defaultCompany = details?.company || searchParams.get('company') || ''
          router.push(`/inventory-management/item-sub-category/${row.id}?company=${defaultCompany}`)
        },
      },
    ],
    [router, details, searchParams],
  )

  const itemColumns = useMemo(
    () => [
      {
        key: 'sku',
        label: 'SKU',
        width: 120,
        render: (value) => (
          <div className="font-monospace fw-semibold text-dark fs-12" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Item Name',
        underlineOnHover: true,
        width: 250,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
            <div className="fw-semibold text-dark fs-13">{value || '—'}</div>
            {record.brand && <span className="text-muted fs-11 me-2">Brand: {record.brand}</span>}
            {record.manufacturer && <span className="text-muted fs-11">Mfg: {record.manufacturer}</span>}
          </div>
        ),
      },
      {
        key: 'base_uom_name',
        label: 'Base UOM',
        width: 120,
        render: (value, record) => (
          <div className="text-wrap fs-12 text-dark" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {value || '—'} {record.base_uom_symbol ? `(${record.base_uom_symbol})` : ''}
          </div>
        ),
      },
      {
        key: 'flags',
        label: 'Type Flags',
        width: 200,
        render: (value, record) => (
          <div className="d-flex flex-wrap gap-1" style={{ minWidth: '150px' }}>
            {record.is_stock_item && (
              <Badge bg="soft-primary" className="text-primary font-monospace">
                Stock
              </Badge>
            )}
            {record.is_service && (
              <Badge bg="soft-info" className="text-info font-monospace">
                Service
              </Badge>
            )}
            {record.is_producible && (
              <Badge bg="soft-success" className="text-success font-monospace">
                Producible
              </Badge>
            )}
            {record.is_tool && (
              <Badge bg="soft-warning" className="text-warning font-monospace">
                Tool
              </Badge>
            )}
            {!record.is_stock_item && !record.is_service && !record.is_producible && !record.is_tool && <span className="text-muted fs-12">—</span>}
          </div>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        width: 100,
        align: 'center',
        render: (value) => (
          <Badge bg={value ? 'soft-success' : 'soft-danger'} className={value ? 'text-success' : 'text-danger'}>
            {value ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
    ],
    [],
  )

  const itemActions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        onClick: (row) => {
          const defaultCompany = details?.company || searchParams.get('company') || ''
          router.push(`/inventory-management/item/${row.id}?company=${defaultCompany}`)
        },
      },
    ],
    [router, details, searchParams],
  )

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Item Category Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="item-category" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit Item Category' : 'Item Category Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} className="" />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.name}` : details?.name || 'Item Category'}</h5>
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
                      Edit Category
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
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={handleSubmitEdit}
                    disabled={submitting}>
                    {submitting ? (
                      <Spinner animation="border" size="sm" className="me-1" />
                    ) : (
                      <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                    )}
                    Save Changes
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
              <h6 className="mb-0">Category Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Code</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.code || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                    <span className="text-dark fw-semibold fs-13">{details?.company_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Parent Category</span>
                    <span className="text-dark fw-semibold fs-13">{details?.parent_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Valuation Method</span>
                    <span className="text-dark fw-semibold fs-13">{details?.valuation_method_display || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Inventory Account</span>
                    <span className="text-dark fw-semibold fs-13">{details?.inventory_account_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">COGS Account</span>
                    <span className="text-dark fw-semibold fs-13">{details?.cogs_account_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Adjustment Account</span>
                    <span className="text-dark fw-semibold fs-13">{details?.adjustment_account_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category Priority</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.category_priority ?? 0}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Status</span>
                    <span className={`badge bg-${details?.is_active ? 'success' : 'secondary'} fw-semibold fs-12`}>
                      {details?.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Sub-categories Count</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.children_count ?? 0}</span>
                  </Col>
                </Row>
              ) : (
                /* Editable Form Grid */
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Category Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control type="text" value={formData.name} onChange={(e) => handleFormChange('name', e.target.value)} required />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Company</Form.Label>
                        <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Parent Category"
                        options={parentOptions}
                        value={formData.parent}
                        onChange={(e) => handleFormChange('parent', e.target.value)}
                        placeholder="Select parent category (optional)..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Valuation Method"
                        required
                        options={valuationOptions}
                        value={formData.valuation_method}
                        onChange={(e) => handleFormChange('valuation_method', e.target.value)}
                        placeholder="Select valuation method..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Inventory Account"
                        options={accountOptionsList}
                        value={formData.inventory_account}
                        onChange={(e) => handleFormChange('inventory_account', e.target.value)}
                        placeholder="Select inventory account..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="COGS Account"
                        options={accountOptionsList}
                        value={formData.cogs_account}
                        onChange={(e) => handleFormChange('cogs_account', e.target.value)}
                        placeholder="Select COGS account..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <UniversalSearchableDropdown
                        label="Adjustment Account"
                        options={accountOptionsList}
                        value={formData.adjustment_account}
                        onChange={(e) => handleFormChange('adjustment_account', e.target.value)}
                        placeholder="Select adjustment account..."
                        showIcon={false}
                      />
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Category Priority</Form.Label>
                        <Form.Control
                          type="number"
                          value={formData.category_priority}
                          onChange={(e) => handleFormChange('category_priority', e.target.value)}
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6} className="d-flex align-items-center mt-4 pt-1">
                      <Form.Group>
                        <Form.Check
                          type="switch"
                          id="edit-category-active-switch"
                          label="Is Active"
                          checked={formData.is_active}
                          onChange={(e) => handleFormChange('is_active', e.target.checked)}
                        />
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
        <Row className="mt-3 g-3">
          <Col xs={12}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                <h6 className="mb-0 fs-14 text-dark fw-bold">Subcategories</h6>
                <span className="badge bg-light text-dark border-light-subtle rounded-pill font-monospace">
                  {subcategories.length}
                </span>
              </div>
              {can.update && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  className="d-inline-flex align-items-center gap-1"
                  onClick={handleCreateSubCategoryRedirect}>
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-14" />
                  <span>Create Subcategory</span>
                </AppButton>
              )}
            </div>
            <ItemSubCategoryTableSection
              data={paginatedSubcategories}
              columns={subCategoryColumns}
              actions={subCategoryActions}
              pagination={subPagination}
              tableLoading={subcategoriesLoading}
              searchText={subSearchText}
              onSearchChange={setSubSearchText}
              pageSize={subPageSize}
              onPageSizeChange={(size) => {
                setSubPageSize(size)
                setSubPage(1)
              }}
              onPageChange={setSubPage}
              company={details?.company || searchParams.get('company') || '1'}
              onRowClick={(row) => router.push(`/inventory-management/item-sub-category/${row.id}?company=${details?.company || searchParams.get('company') || ''}`)}
            />
          </Col>

          <Col xs={12} className="mt-4">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                <h6 className="mb-0 fs-14 text-dark fw-bold">Items</h6>
                <span className="badge bg-light text-dark border-light-subtle rounded-pill font-monospace">
                  {items.length}
                </span>
              </div>
              {can.update && (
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
        fetchData={() => itemCategoryApi.getHistory(categoryId)}
        modelName={`Item Category: ${details?.name || ''}`}
      />
    </PageAccessGuard>
  )
}

export default ItemCategoryDetailsPage
