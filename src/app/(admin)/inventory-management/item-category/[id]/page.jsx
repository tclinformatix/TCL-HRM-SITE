'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import SmartTableSection from '@/components/table/SmartTableSection'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'
import { itemCategoryApi } from '../utils/itemCategoryApi'
import { showToast } from '@/utils/toast'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useItemSubCategoryTableConfig } from '../../item-sub-category/hooks/useItemSubCategoryTableConfig'
import { useItemTableConfig } from '../../item/hooks/useItemTableConfig'
import useModulePermissions from '@/hooks/useModulePermissions'

const ItemCategoryDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const categoryId = params?.id



  const { loading: permissionsLoading, can } = useModulePermissions('item-category')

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
  const [utilsCompany, setUtilsCompany] = useState('')
  const [valuationMethodOptions, setValuationMethodOptions] = useState([])

  // Edit form states
  const [formData, setFormData] = useState({
    name: '',
    parent: '',
    valuation_method: '',
    inventory_account: '',
    cogs_account: '',
    adjustment_account: '',
    wip_account: '',
    direct_cost_account: '',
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
        wip_account: data.wip_account || '',
        direct_cost_account: data.direct_cost_account || '',
        is_active: data.is_active ?? true,
        category_priority: data.category_priority ?? 0,
      })

      // Fetch options using the category's company ID
      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        const utils = await itemCategoryApi.getUtils({ static: 'true' })
        setUtilsCompany(companyId)

        if (utils?.valuation_method) {
          const methods = Object.entries(utils.valuation_method).map(([value, label]) => ({
            value,
            label,
          }))
          setValuationMethodOptions(methods)
        } else {
          setValuationMethodOptions([])
        }

      }
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load item category details.', 'danger')
      }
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
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load subcategories.', 'danger')
      }
    } finally {
      setSubcategoriesLoading(false)
    }

    try {
      const itemsList = await itemCategoryApi.getItems(companyId, categoryId)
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
        wip_account: details.wip_account || '',
        direct_cost_account: details.direct_cost_account || '',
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
        wip_account: formData.wip_account ? formData.wip_account : null,
        direct_cost_account: formData.direct_cost_account ? formData.direct_cost_account : null,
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
  // Paginated pickers; this category itself is dropped from the parents to avoid a cycle.
  const parentField = useUtilsOptions(itemCategoryApi.getUtils, 'item_categories', {
    params: { company_id: utilsCompany },
    enabled: !!utilsCompany,
    labelKey: 'name',
  })
  const parentDropdown = useMemo(() => {
    const notSelf = (rows) => rows.filter((cat) => String(cat.id ?? cat.value) !== String(categoryId))
    return {
      ...parentField.dropdownProps,
      options: notSelf(parentField.options),
      fetchOptions: async (search, page) => {
        const res = await parentField.fetchOptions(search, page)
        return { ...res, results: notSelf(res.results) }
      },
    }
  }, [parentField, categoryId])
  const parentOptions = parentDropdown.options
  const valuationOptions = useOpt(valuationMethodOptions, 'value', 'label')
  const accountField = useUtilsOptions(itemCategoryApi.getUtils, 'accounts', {
    params: { company_id: utilsCompany },
    enabled: !!utilsCompany,
    labelKey: (acc) => `${acc.name} (${acc.code})`,
    searchParam: 'account_search',
  })
  const accountOptionsList = accountField.options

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

  const handleDeleteSuccess = useCallback(() => {
    showToast('Item Category deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item-category?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  // Redirect to Create Item
  const handleCreateItemRedirect = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item?company=${defaultCompany}&category_id=${categoryId}&create=true`)
  }

  const { columns: rawSubCategoryColumns, actions: subCategoryActions } = useItemSubCategoryTableConfig({
    onView: (row) => {
      const defaultCompany = details?.company || searchParams.get('company') || ''
      router.push(`/inventory-management/item-sub-category/${row.id}?company=${defaultCompany}&from=item-category&source_id=${categoryId}`)
    },
  })

  const subCategoryColumns = useMemo(
    () => rawSubCategoryColumns.filter((col) => col.key !== 'category_name' && col.key !== 'category_code'),
    [rawSubCategoryColumns],
  )

  const { columns: rawItemColumns, actions: itemActions } = useItemTableConfig({
    onView: (row) => {
      const defaultCompany = details?.company || searchParams.get('company') || ''
      router.push(`/inventory-management/item/${row.id}?company=${defaultCompany}`)
    },
  })

  const itemColumns = useMemo(
    () => rawItemColumns.filter((col) => col.key !== 'checkbox' && col.key !== 'category_name'),
    [rawItemColumns],
  )

  return (
    <PageAccessGuard featureName="item-category" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Item Category Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Item Category' : 'Item Category Details'} />

      <DetailsPageHeader
        record={details}
        can={can}
        api={itemCategoryApi}
        modelName="Item Category"
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        onDeleteSuccess={handleDeleteSuccess}
      />

      <DetailsCard
        title="Category Specifications"
        isEditing={isEditing}
        editContent={
          <Form onSubmit={handleSubmitEdit}>
            <Row className="g-3">
              <DetailsFormField
                label="Category Name"
                required
                type="text"
                value={formData.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
              />

              <DetailsFormField label="Company">
                <Form.Control type="text" value={details?.company_name || ''} disabled className="bg-light" />
              </DetailsFormField>

              <DetailsFormField label="Parent Category">
                <UniversalSearchableDropdown
                  {...parentDropdown}
                  options={parentOptions}
                  initialLabel={details?.parent_name || null}
                  value={formData.parent}
                  onChange={(e) => handleFormChange('parent', e.target.value)}
                  placeholder="Select parent category (optional)..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Valuation Method" required>
                <UniversalSearchableDropdown
                  options={valuationOptions}
                  value={formData.valuation_method}
                  onChange={(e) => handleFormChange('valuation_method', e.target.value)}
                  placeholder="Select valuation method..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Inventory Account">
                <UniversalSearchableDropdown
                  {...accountField.dropdownProps}
                  options={accountOptionsList}
                  initialLabel={details?.inventory_account_name || null}
                  value={formData.inventory_account}
                  onChange={(e) => handleFormChange('inventory_account', e.target.value)}
                  placeholder="Select inventory account..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="COGS Account">
                <UniversalSearchableDropdown
                  {...accountField.dropdownProps}
                  options={accountOptionsList}
                  initialLabel={details?.cogs_account_name || null}
                  value={formData.cogs_account}
                  onChange={(e) => handleFormChange('cogs_account', e.target.value)}
                  placeholder="Select COGS account..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Adjustment Account">
                <UniversalSearchableDropdown
                  {...accountField.dropdownProps}
                  options={accountOptionsList}
                  initialLabel={details?.adjustment_account_name || null}
                  value={formData.adjustment_account}
                  onChange={(e) => handleFormChange('adjustment_account', e.target.value)}
                  placeholder="Select adjustment account..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="WIP Account">
                <UniversalSearchableDropdown
                  {...accountField.dropdownProps}
                  options={accountOptionsList}
                  initialLabel={details?.wip_account_name || null}
                  value={formData.wip_account}
                  onChange={(e) => handleFormChange('wip_account', e.target.value)}
                  placeholder="Select WIP account..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Direct Cost Account">
                <UniversalSearchableDropdown
                  {...accountField.dropdownProps}
                  options={accountOptionsList}
                  initialLabel={details?.direct_cost_account_name || null}
                  value={formData.direct_cost_account}
                  onChange={(e) => handleFormChange('direct_cost_account', e.target.value)}
                  placeholder="Select direct cost account..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField
                label="Category Priority"
                type="number"
                value={formData.category_priority}
                onChange={(e) => handleFormChange('category_priority', e.target.value)}
              />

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
        }
      >
        <DetailsField label="Category Code" value={details?.code} fontMonospace />
        <DetailsField label="Category Name" value={details?.name} />
        <DetailsField label="Company" value={details?.company_name} />
        <DetailsField label="Parent Category" value={details?.parent_name} />
        <DetailsField label="Valuation Method" value={details?.valuation_method_display} />
        <DetailsField label="Inventory Account" value={details?.inventory_account_name} />
        <DetailsField label="COGS Account" value={details?.cogs_account_name} />
        <DetailsField label="Adjustment Account" value={details?.adjustment_account_name} />
        <DetailsField label="WIP Account" value={details?.wip_account_name} />
        <DetailsField label="Direct Cost Account" value={details?.direct_cost_account_name} />
        <DetailsField label="Category Priority" value={details?.category_priority ?? 0} fontMonospace />
        <DetailsField label="Status" xl={3} lg={4} sm={6}>
          <span className={`badge bg-${details?.is_active ? 'success' : 'secondary'} fw-semibold fs-12`}>
            {details?.is_active ? 'Active' : 'Inactive'}
          </span>
        </DetailsField>
        <DetailsField label="Children Count" value={details?.children_count ?? 0} fontMonospace />
      </DetailsCard>

      {!isEditing && (
        <Row className="mt-3 g-3">
          <Col xs={12}>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2">
                <h6 className="mb-0 fs-14 text-dark fw-bold">Subcategories</h6>
                <span className="badge bg-light text-dark border-light-`subt`le rounded-pill font-monospace">
                  {subcategories.length}
                </span>
              </div>
            </div>
            <SmartTableSection
              data={paginatedSubcategories}
              columns={subCategoryColumns}
              actions={subCategoryActions}
              can={{ delete: false, auditView: false, view: true }}
              searchPlaceholder="search by name..."
              pagination={subPagination}
              tableLoading={subcategoriesLoading}
              searchText={subSearchText}
              onSearchChange={setSubSearchText}
              searchActions={can.update && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  onClick={handleCreateSubCategoryRedirect}>
                  Create Subcategory
                </AppButton>
              )}
              pageSize={subPageSize}
              onPageSizeChange={(size) => {
                setSubPageSize(size)
                setSubPage(1)
              }}
              onPageChange={setSubPage}
              company={details?.company || searchParams.get('company') || '1'}
              onRowClick={(row) => router.push(`/inventory-management/item-sub-category/${row.id}?company=${details?.company || searchParams.get('company') || ''}&from=item-category&source_id=${categoryId}`)}
              emptyText="No Item Subcategories Found."
              selectCompanyText="Select A Company To Load Item Subcategories."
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
            </div>
            <SmartTableSection
              data={paginatedItems}
              columns={itemColumns}
              actions={itemActions}
              can={{ create: false, delete: false, auditView: false, view: true }}
              searchPlaceholder="search by name, sku..."
              pagination={itemPagination}
              tableLoading={itemsLoading}
              searchText={itemSearchText}
              onSearchChange={setItemSearchText}
              searchActions={can.update && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:add-circle-broken"
                  className="d-inline-flex align-items-center gap-1"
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
              onRowClick={(row) => router.push(`/inventory-management/item/${row.id}?company=${details?.company || searchParams.get('company') || ''}`)}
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

export default ItemCategoryDetailsPage
