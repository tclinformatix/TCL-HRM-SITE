'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, Col, Row, Form, Badge, Tab } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemApi } from '../utils/itemApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import SupplierLinkModal from '../modals/SupplierLinkModal'
import { useItemSupplierTableConfig } from '../hooks/useItemSupplierTableConfig'
import useTabState from '@/hooks/useTabState'
import ItemSuppliersTab from '../components/ItemSuppliersTab'
import ItemUomsTab from '../components/ItemUomsTab'
import ItemUomConversionsTab from '../components/ItemUomConversionsTab'
import ItemSerialsTab from '../components/ItemSerialsTab'
import ItemBatchesTab from '../components/ItemBatchesTab'
import CardTabs from '@/components/ui/CardTabs'
import ItemStockPanel from './components/ItemStockPanel'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import StatusBadge from '@/components/ui/StatusBadge'

const ItemDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const itemId = params?.id

  const supplierModal = useModal()
  const deleteSupplierConfirm = useModal()

  const { loading: permissionsLoading, can } = useModulePermissions('item', [
    'view', 'create', 'update', 'delete', 'audit-view'
  ])
  const { loading: uomPermLoading, can: canUom } = useModulePermissions('unit-of-measurement', ['view'])
  const { loading: uomConvPermLoading, can: canUomConv } = useModulePermissions('uom-conversion', ['view'])
  const { loading: serialPermLoading, can: canSerial } = useModulePermissions('serial', ['view'])
  const { loading: batchPermLoading, can: canBatch } = useModulePermissions('batch', ['view'])

  const [details, setDetails] = useState(null)
  const [suppliers, setSuppliers] = useState([])
  const [suppliersPagination, setSuppliersPagination] = useState(EMPTY_PAGINATION)
  const [pageLoading, setPageLoading] = useState(true)
  const [suppliersLoading, setSuppliersLoading] = useState(false)
  const [supplierPageNo, setSupplierPageNo] = useState(1)
  const [supplierPageSize, setSupplierPageSize] = useState(10)
  const [supplierSearchText, setSupplierSearchText] = useState('')
  const [debouncedSupplierSearchText, setDebouncedSupplierSearchText] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState(null)

  const allPermissionsLoading = permissionsLoading || uomPermLoading || uomConvPermLoading || serialPermLoading || batchPermLoading

  const uiPermissions = useMemo(() => {
    return {
      suppliers: {
        canView: can.view,
      },
      uom: {
        canView: canUom.view,
      },
      uomConversion: {
        canView: canUomConv.view,
      },
      serial: {
        canView: canSerial.view && details?.is_serial_tracked,
      },
      batch: {
        canView: canBatch.view && details?.is_batch_tracked,
      },
    }
  }, [can.view, canUom.view, canUomConv.view, canSerial.view, canBatch.view, details?.is_serial_tracked, details?.is_batch_tracked])

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.suppliers.canView) return 'suppliers'
    if (uiPermissions.uom.canView) return 'uom'
    if (uiPermissions.uomConversion.canView) return 'uomConversion'
    if (uiPermissions.serial.canView) return 'serial'
    if (uiPermissions.batch.canView) return 'batch'
    return 'suppliers'
  }, [uiPermissions])

  const [activeTab, setActiveTab] = useTabState('tab', firstAuthorizedTab)

  const tabsConfig = useMemo(() => [
    {
      eventKey: 'suppliers',
      label: 'Linked Suppliers',
      icon: 'solar:users-group-two-rounded-broken',
      badge: suppliersPagination.totalRecords,
      visible: uiPermissions.suppliers.canView,
    },
    {
      eventKey: 'uom',
      label: 'Unit of Measurement',
      icon: 'solar:scale-broken',
      visible: uiPermissions.uom.canView,
    },
    {
      eventKey: 'uomConversion',
      label: 'UOM Conversion',
      icon: 'solar:transfer-horizontal-broken',
      visible: uiPermissions.uomConversion.canView,
    },
    {
      eventKey: 'serial',
      label: 'Serial Numbers',
      icon: 'solar:barcode-broken',
      visible: uiPermissions.serial.canView,
    },
    {
      eventKey: 'batch',
      label: 'Batches',
      icon: 'solar:box-broken',
      visible: uiPermissions.batch.canView,
    },
  ], [suppliersPagination.totalRecords, uiPermissions])

  // Options states
  const [valuationMethodOptionsList, setValuationMethodOptionsList] = useState([])
  const [optionsCompany, setOptionsCompany] = useState('')

  // Edit form states
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    category: '',
    sub_category: '',
    base_uom: '',
    purchase_uom: '',
    sale_uom: '',
    is_stock_item: false,
    is_consumable: false,
    is_service: false,
    is_producible: false,
    is_tool: false,
    min_stock_level: '0.000',
    reorder_qty: '0.000',
    is_batch_tracked: false,
    is_serial_tracked: false,
    barcode: '',
    description: '',
    specification: '',
    brand: '',
    manufacturer: '',
    weight: '',
    weight_uom: '',
    length: '',
    width: '',
    height: '',
    hs_code: '',
    default_tax_code: '',
    image_url: '',
    default_warehouse: '',
    valuation_method_override: '',
    is_active: true,
  })

  // Supplier modal states
  const [selectedSupplierLink, setSelectedSupplierLink] = useState(null)

  const loadOptions = useCallback(async (companyId, categoryId = '') => {
    if (!companyId) return
    try {
      // Static choices here; the pickers below page through the utils endpoint.
      const utils = await itemApi.getUtils({ static: 'true' })
      setOptionsCompany(companyId)

      if (utils.valuation_method) {
        const methods = Object.entries(utils.valuation_method).map(([value, label]) => ({
          value,
          label,
        }))
        setValuationMethodOptionsList(methods)
      } else {
        setValuationMethodOptionsList([])
      }
      setApiError(null)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  const fetchSuppliers = useCallback(async ({
    page = 1,
    pageSize = 10,
    search = '',
  } = {}) => {
    if (!itemId) return
    setSuppliersLoading(true)
    try {
      const filters = search ? { search } : {}
      const data = await itemApi.listSuppliers(itemId, pageSize, page, filters)
      setSuppliers(data.results || [])
      setSuppliersPagination({
        currentPage: data.current_page ?? data.pagination?.current_page ?? page,
        totalPage: data.total_pages ?? data.pagination?.total_pages ?? 1,
        previousPage: data.previous ?? (data.pagination?.has_previous ? page - 1 : null),
        nextPage: data.next ?? (data.pagination?.has_next ? page + 1 : null),
        totalRecords: data.count ?? data.pagination?.total_count ?? 0,
      })
      setApiError(null)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch linked suppliers.', 'danger')
      }
    } finally {
      setSuppliersLoading(false)
    }
  }, [itemId])

  const loadDetails = useCallback(async () => {
    if (!itemId) return
    setPageLoading(true)
    try {
      const data = await itemApi.getDetails(itemId)
      setDetails(data)

      // Initialize form data
      setFormData({
        sku: data.sku || '',
        name: data.name || '',
        category: data.category?.id || '',
        sub_category: data.sub_category || '',
        base_uom: data.base_uom || '',
        purchase_uom: data.purchase_uom || '',
        sale_uom: data.sale_uom || '',
        is_stock_item: !!data.is_stock_item,
        is_consumable: !!data.is_consumable,
        is_service: !data.is_stock_item && !!data.is_service,
        is_producible: !!data.is_producible,
        is_tool: !!data.is_tool,
        min_stock_level: data.min_stock_level || '0.000',
        reorder_qty: data.reorder_qty || '0.000',
        is_batch_tracked: !!data.is_batch_tracked,
        is_serial_tracked: !!data.is_serial_tracked,
        barcode: data.barcode || '',
        description: data.description || '',
        specification: data.specification || '',
        brand: data.brand || '',
        manufacturer: data.manufacturer || '',
        weight: data.weight || '',
        weight_uom: data.weight_uom || '',
        length: data.length || '',
        width: data.width || '',
        height: data.height || '',
        hs_code: data.hs_code || '',
        default_tax_code: data.default_tax_code || '',
        image_url: data.image_url || '',
        default_warehouse: data.default_warehouse || '',
        valuation_method_override: data.valuation_method_override || '',
        is_active: !!data.is_active,
      })

      // Load companies-based utils options for editing
      if (data.company) {
        await loadOptions(data.company, data.category?.id || '')
      }
      setApiError(null)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load item details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [itemId, loadOptions])

  const refreshItemDetails = useCallback(async () => {
    await Promise.all([
      loadDetails(),
      fetchSuppliers({
        page: supplierPageNo,
        pageSize: supplierPageSize,
        search: debouncedSupplierSearchText,
      }),
    ])
  }, [loadDetails, fetchSuppliers, supplierPageNo, supplierPageSize, debouncedSupplierSearchText])

  useEffect(() => {
    loadDetails()
    fetchSuppliers({
      page: 1,
      pageSize: 10,
      search: '',
    })
  }, [loadDetails, fetchSuppliers])

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSupplierPageNo(1)
      setDebouncedSupplierSearchText(supplierSearchText.trim())
    }, 450)

    return () => clearTimeout(timeout)
  }, [supplierSearchText])

  useEffect(() => {
    if (activeTab === 'suppliers') {
      fetchSuppliers({
        page: supplierPageNo,
        pageSize: supplierPageSize,
        search: debouncedSupplierSearchText,
      })
    }
  }, [activeTab, fetchSuppliers, supplierPageNo, supplierPageSize, debouncedSupplierSearchText])


  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    const from = searchParams.get('from')
    const sourceId = searchParams.get('source_id')

    if (from === 'item-sub-category' && sourceId) {
      router.push(`/inventory-management/item-sub-category/${sourceId}?company=${defaultCompany}`)
    } else {
      router.push(`/inventory-management/item?company=${defaultCompany}`)
    }
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleItemTypeChange = (type) => {
    setFormData((prev) => ({
      ...prev,
      is_stock_item: type === 'stock',
      is_service: type === 'service',
    }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        sku: details.sku || '',
        name: details.name || '',
        category: details.category?.id || '',
        sub_category: details.sub_category || '',
        base_uom: details.base_uom || '',
        purchase_uom: details.purchase_uom || '',
        sale_uom: details.sale_uom || '',
        is_stock_item: !!details.is_stock_item,
        is_consumable: !!details.is_consumable,
        is_service: !details.is_stock_item && !!details.is_service,
        is_producible: !!details.is_producible,
        is_tool: !!details.is_tool,
        min_stock_level: details.min_stock_level || '0.000',
        reorder_qty: details.reorder_qty || '0.000',
        is_batch_tracked: !!details.is_batch_tracked,
        is_serial_tracked: !!details.is_serial_tracked,
        barcode: details.barcode || '',
        description: details.description || '',
        specification: details.specification || '',
        brand: details.brand || '',
        manufacturer: details.manufacturer || '',
        weight: details.weight || '',
        weight_uom: details.weight_uom || '',
        length: details.length || '',
        width: details.width || '',
        height: details.height || '',
        hs_code: details.hs_code || '',
        default_tax_code: details.default_tax_code || '',
        image_url: details.image_url || '',
        default_warehouse: details.default_warehouse || '',
        valuation_method_override: details.valuation_method_override || '',
        is_active: !!details.is_active,
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (
      !formData.name.trim() ||
      !formData.sub_category ||
      !formData.base_uom ||
      !formData.purchase_uom ||
      !formData.sale_uom ||
      !(
        formData.is_stock_item ||
        formData.is_consumable ||
        formData.is_service ||
        formData.is_producible ||
        formData.is_tool
      )
    ) {
      showToast('Please fill out all required fields, including at least one Type Flag.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const patchData = {
        name: formData.name.trim(),
        sub_category: formData.sub_category,
        base_uom: formData.base_uom,
        purchase_uom: formData.purchase_uom || null,
        sale_uom: formData.sale_uom || null,
        is_stock_item: formData.is_stock_item,
        is_consumable: formData.is_consumable,
        is_service: formData.is_service,
        is_producible: formData.is_producible,
        is_tool: formData.is_tool,
        min_stock_level: String(formData.min_stock_level || '0.000'),
        reorder_qty: String(formData.reorder_qty || '0.000'),
        is_batch_tracked: formData.is_batch_tracked,
        is_serial_tracked: formData.is_serial_tracked,
        barcode: formData.barcode.trim() || null,
        description: formData.description.trim() || null,
        specification: formData.specification.trim() || null,
        brand: formData.brand.trim() || null,
        manufacturer: formData.manufacturer.trim() || null,
        weight: formData.weight ? String(formData.weight) : null,
        weight_uom: formData.weight_uom || null,
        length: formData.length ? String(formData.length) : null,
        width: formData.width ? String(formData.width) : null,
        height: formData.height ? String(formData.height) : null,
        hs_code: formData.hs_code.trim() || null,
        default_tax_code: formData.default_tax_code || null,
        image_url: formData.image_url.trim() || null,
        default_warehouse: formData.default_warehouse || null,
        valuation_method_override: formData.valuation_method_override || null,
        is_active: formData.is_active,
      }

      await itemApi.update(itemId, patchData)
      showToast('Item details updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update item details.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Linked Supplier CRUD Operations
  const handleSupplierSubmit = async (payload) => {
    setSubmitting(true)
    try {
      if (selectedSupplierLink) {
        // Edit supplier link
        await itemApi.updateSupplier(itemId, payload)
        showToast('Supplier link updated successfully.', 'success')
      } else {
        // Add supplier link
        await itemApi.addSupplier(itemId, payload)
        showToast('Supplier linked successfully.', 'success')
      }
      supplierModal.hide()
      setSelectedSupplierLink(null)
      await refreshItemDetails()
    } catch (err) {
      showToast(err.message || 'Failed to save supplier link.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSupplierLink = async () => {
    if (!selectedSupplierLink?.id) return
    setSubmitting(true)
    try {
      await itemApi.removeSupplier(itemId, selectedSupplierLink.id)
      showToast('Supplier unlinked successfully.', 'success')
      deleteSupplierConfirm.hide()
      setSelectedSupplierLink(null)
      await refreshItemDetails()
    } catch (err) {
      showToast(err.message || 'Failed to remove supplier link.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleTogglePreferredSupplier = async (supplierRecord) => {
    if (!can.update) return
    try {
      await itemApi.setPreferredSupplier(itemId, supplierRecord.id)
      showToast(`Set ${supplierRecord.supplier_name} as preferred supplier.`, 'success')
      await refreshItemDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update preferred supplier.', 'danger')
    }
  }

  const handleDeleteSuccess = useCallback(() => {
    showToast('Item deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  // Option lists constructed using useOpt
  // Paginated, server-searchable pickers (MetadataBuilder keys of item/utils)
  const companyParams = { company_id: optionsCompany }
  const categoryField = useUtilsOptions(itemApi.getUtils, 'categories', {
    params: companyParams, enabled: !!optionsCompany, labelKey: 'name',
  })
  const subCategoryField = useUtilsOptions(itemApi.getUtils, 'sub_categories', {
    params: { company_id: optionsCompany, category_id: formData.category },
    enabled: !!optionsCompany && !!formData.category,
    labelKey: 'name',
  })
  const uomField = useUtilsOptions(itemApi.getUtils, 'uom', {
    params: companyParams,
enabled: !!optionsCompany,
    labelKey: (u) => `${u.name} (${u.symbol})`,
searchParam: 'uom_search',
  })
  const warehouseField = useUtilsOptions(itemApi.getUtils, 'warehouse', {
    params: companyParams, enabled: !!optionsCompany, labelKey: 'name',
  })
  const taxCodeField = useUtilsOptions(itemApi.getUtils, 'tax_codes', {
    params: companyParams, enabled: !!optionsCompany, labelKey: 'name',
  })
  const supplierField = useUtilsOptions(itemApi.getUtils, 'supplier', {
    params: companyParams,
enabled: !!optionsCompany,
    labelKey: (sp) => sp.supplier_name || sp.name || '',
  })
  const categoryOptions = categoryField.options
  const subCategoryOptions = subCategoryField.options
  const uomOptions = uomField.options
  const warehouseOptions = warehouseField.options
  const taxCodeOptions = taxCodeField.options
  const supplierOptions = supplierField.options
  const uomLabel = (d) => (d ? (d.symbol ? `${d.name} (${d.symbol})` : d.name) : null)

  // Table Configuration for Linked Suppliers
  const { supplierColumns, supplierActions } = useItemSupplierTableConfig({
    can,
    handleTogglePreferredSupplier,
    setSelectedSupplierLink,
    supplierModal,
    deleteSupplierConfirm,
  })

  const openAccountReport = useCallback((account) => {
    if (!account?.account_id) return
    const qs = new URLSearchParams({
      company: String(details?.company || ''),
      account: String(account.account_id),
      path: String(account.account_id),
    })
    window.open(`/accounting/accounting-reports?${qs.toString()}`, '_blank', 'noopener,noreferrer')
  }, [details?.company])

  const renderAccountDetails = (account) => {
    if (!account?.account_name && !account?.account_code) return '—'

    const clickable = !!account?.account_id

    return (
      <span
        className={`text-dark fs-13 fw-semibold${clickable ? ' text-primary' : ''}`}
        style={clickable ? { cursor: 'pointer' } : undefined}
        role={clickable ? 'button' : undefined}
        tabIndex={clickable ? 0 : undefined}
        onClick={clickable ? () => openAccountReport(account) : undefined}
        onKeyDown={clickable ? (e) => (e.key === 'Enter' || e.key === ' ') && openAccountReport(account) : undefined}
        title={clickable ? 'Open in Financial Reports' : undefined}
      >
        {account?.account_name || '—'}
        {account?.account_code && (
          <small className="d-block text-primary fw-normal font-monospace">
            {account.account_code}
          </small>
        )}
      </span>
    )
  }

  return (
    <PageAccessGuard featureName="item" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={allPermissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Item Details"
        message={allPermissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title={isEditing ? 'Edit Item' : 'Item Details'} />

      {/* Header and main actions */}
      <DetailsPageHeader
        record={details}
        can={can}
        api={itemApi}
        modelName="Item"
        title={
          <div className="d-flex align-items-center gap-2">
            <span>{details?.name}</span>
          </div>
        }
        customStatus={details?.is_active ? 'Active' : 'Inactive'}
        subTitle={details?.sku ? `SKU: ${details.sku}` : ''}
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        showDelete={details?.is_active}
        saveDisabled={
          !formData.name?.trim() ||
          !formData.sub_category ||
          !formData.base_uom ||
          !formData.purchase_uom ||
          !formData.sale_uom ||
          !(
            formData.is_stock_item ||
            formData.is_consumable ||
            formData.is_service ||
            formData.is_producible ||
            formData.is_tool
          )
        }
        onDeleteSuccess={handleDeleteSuccess}
      />

      <DetailsCard
        title="Item Specifications"
        isEditing={isEditing}
        editContent={
          <Form onSubmit={handleSubmitEdit}>
            <Row className="g-3">
              <Col md={12}>
                <h6 className="text-primary border-bottom pb-1">Core Information</h6>
              </Col>

              <DetailsFormField
                label="Item Name"
                required
                md={12}
                type="text"
                value={formData.name}
                onChange={(e) => handleFormChange('name', e.target.value)}
              />

              <DetailsFormField label="Category" required md={4}>
                <UniversalSearchableDropdown
                  {...categoryField.dropdownProps}
                  options={categoryOptions}
                  initialLabel={details?.category?.name || null}
                  value={formData.category}
                  onChange={(e) => {
                    const catId = e.target.value
                    handleFormChange('category', catId)
                    handleFormChange('sub_category', '')
                  }}
                  placeholder="Select category..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Sub Category" required md={4}>
                <UniversalSearchableDropdown
                  {...subCategoryField.dropdownProps}
                  options={subCategoryOptions}
                  initialLabel={details?.sub_category_detail?.name || null}
                  value={formData.sub_category}
                  onChange={(e) => handleFormChange('sub_category', e.target.value)}
                  placeholder="Select sub category..."
                  showIcon={false}
                  disabled={!formData.category}
                />
              </DetailsFormField>

              <DetailsFormField label="Base UOM" required md={4}>
                <UniversalSearchableDropdown
                  {...uomField.dropdownProps}
                  options={uomOptions}
                  initialLabel={uomLabel(details?.base_uom_detail)}
                  value={formData.base_uom}
                  onChange={(e) => handleFormChange('base_uom', e.target.value)}
                  placeholder="Select base UOM..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Purchase UOM" required md={4}>
                <UniversalSearchableDropdown
                  {...uomField.dropdownProps}
                  options={uomOptions}
                  initialLabel={uomLabel(details?.purchase_uom_detail)}
                  value={formData.purchase_uom}
                  onChange={(e) => handleFormChange('purchase_uom', e.target.value)}
                  placeholder="Select purchase UOM..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Sale UOM" required md={4}>
                <UniversalSearchableDropdown
                  {...uomField.dropdownProps}
                  options={uomOptions}
                  initialLabel={uomLabel(details?.sale_uom_detail)}
                  value={formData.sale_uom}
                  onChange={(e) => handleFormChange('sale_uom', e.target.value)}
                  placeholder="Select sale UOM..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Valuation Method Override" md={4}>
                <UniversalSearchableDropdown
                  options={valuationMethodOptionsList}
                  value={formData.valuation_method_override}
                  onChange={(e) => handleFormChange('valuation_method_override', e.target.value)}
                  placeholder="System Default"
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField label="Default Warehouse" md={4}>
                <UniversalSearchableDropdown
                  {...warehouseField.dropdownProps}
                  options={warehouseOptions}
                  value={formData.default_warehouse}
                  onChange={(e) => handleFormChange('default_warehouse', e.target.value)}
                  placeholder="Select warehouse..."
                  showIcon={false}
                />
              </DetailsFormField>

              {/* Type Flags */}
              <Col md={12} className="mt-4">
                <h6 className="text-primary border-bottom pb-1">
                  Type Flags <span className="text-danger">*</span>
                </h6>
              </Col>

              <Col md={12} className="d-flex flex-wrap align-items-start gap-5 py-2">
                <div className="d-flex flex-column gap-2" role="radiogroup" aria-label="Item type">
                  <Form.Check
                    type="radio"
                    name="edit-item-type"
                    id="edit-is-stock-item"
                    label="Stock Item"
                    checked={formData.is_stock_item}
                    readOnly
                    onClick={() => handleItemTypeChange(formData.is_stock_item ? null : 'stock')}
                  />
                  <Form.Check
                    type="radio"
                    name="edit-item-type"
                    id="edit-is-service"
                    label="Service"
                    checked={formData.is_service}
                    readOnly
                    onClick={() => handleItemTypeChange(formData.is_service ? null : 'service')}
                  />
                </div>

                <div className="d-flex flex-column gap-2">
                  <Form.Check
                    type="checkbox"
                    id="edit-is-consumable"
                    label="Consumable"
                    checked={formData.is_consumable}
                    onChange={(e) => handleFormChange('is_consumable', e.target.checked)}
                  />
                  <Form.Check
                    type="checkbox"
                    id="edit-is-producible"
                    label="Producible"
                    checked={formData.is_producible}
                    onChange={(e) => handleFormChange('is_producible', e.target.checked)}
                  />
                  <Form.Check
                    type="checkbox"
                    id="edit-is-tool"
                    label="Tool"
                    checked={formData.is_tool}
                    onChange={(e) => handleFormChange('is_tool', e.target.checked)}
                  />
                </div>
              </Col>

              {/* Tracking */}
              <Col md={12} className="mt-4">
                <h6 className="text-primary border-bottom pb-1">Tracking</h6>
              </Col>

              <Col md={12} className="d-flex flex-column gap-2 py-2">
                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-batch-tracked"
                    label="Is Batch Tracked"
                    checked={formData.is_batch_tracked}
                    onChange={(e) => handleFormChange('is_batch_tracked', e.target.checked)}
                  />
                </Form.Group>

                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-serial-tracked"
                    label="Is Serial Tracked"
                    checked={formData.is_serial_tracked}
                    onChange={(e) => handleFormChange('is_serial_tracked', e.target.checked)}
                  />
                </Form.Group>

                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-active"
                    label="Is Active Status"
                    checked={formData.is_active}
                    onChange={(e) => handleFormChange('is_active', e.target.checked)}
                  />
                </Form.Group>
              </Col>

              {!(formData.is_stock_item || formData.is_consumable || formData.is_service || formData.is_producible || formData.is_tool) && (
                <Col md={12} className="mt-0">
                  <small className="text-danger">
                    At least one Type Flag (Stock, Consumable, Service, Producible, or Tool) must be selected.
                  </small>
                </Col>
              )}

              {/* Stock Control */}
              <Col md={12} className="mt-3">
                <h6 className="text-primary border-bottom pb-1">Stock Control & Tax</h6>
              </Col>

              <DetailsFormField
                label="Min Stock Level"
                md={4}
                type="number"
                step="0.001"
                value={formData.min_stock_level}
                onChange={(e) => handleFormChange('min_stock_level', e.target.value)}
              />

              <DetailsFormField
                label="Reorder Quantity"
                md={4}
                type="number"
                step="0.001"
                value={formData.reorder_qty}
                onChange={(e) => handleFormChange('reorder_qty', e.target.value)}
              />

              <DetailsFormField label="Default Tax Code" md={4}>
                <UniversalSearchableDropdown
                  {...taxCodeField.dropdownProps}
                  options={taxCodeOptions}
                  value={formData.default_tax_code}
                  onChange={(e) => handleFormChange('default_tax_code', e.target.value)}
                  placeholder="Select tax code..."
                  showIcon={false}
                />
              </DetailsFormField>

              {/* Catalogue Details */}
              <Col md={12} className="mt-4">
                <h6 className="text-primary border-bottom pb-1">Rich Catalogue (Optional)</h6>
              </Col>

              <DetailsFormField
                label="Brand"
                md={4}
                type="text"
                value={formData.brand}
                onChange={(e) => handleFormChange('brand', e.target.value)}
                placeholder="e.g. Samsung"
              />

              <DetailsFormField
                label="Manufacturer"
                md={4}
                type="text"
                value={formData.manufacturer}
                onChange={(e) => handleFormChange('manufacturer', e.target.value)}
                placeholder="e.g. Samsung Electronics"
              />

              <DetailsFormField
                label="Barcode"
                md={4}
                type="text"
                value={formData.barcode}
                onChange={(e) => handleFormChange('barcode', e.target.value)}
                placeholder="e.g. 880608..."
              />

              <DetailsFormField
                label="Weight"
                md={3}
                type="number"
                step="0.001"
                value={formData.weight}
                onChange={(e) => handleFormChange('weight', e.target.value)}
                placeholder="e.g. 1.500"
              />

              <DetailsFormField label="Weight UOM" md={3}>
                <UniversalSearchableDropdown
                  {...uomField.dropdownProps}
                  options={uomOptions}
                  value={formData.weight_uom}
                  onChange={(e) => handleFormChange('weight_uom', e.target.value)}
                  placeholder="Select weight UOM..."
                  showIcon={false}
                />
              </DetailsFormField>

              <DetailsFormField
                label="Length"
                md={2}
                type="number"
                step="0.001"
                value={formData.length}
                onChange={(e) => handleFormChange('length', e.target.value)}
                placeholder="e.g. 10.000"
              />

              <DetailsFormField
                label="Width"
                md={2}
                type="number"
                step="0.001"
                value={formData.width}
                onChange={(e) => handleFormChange('width', e.target.value)}
                placeholder="e.g. 5.000"
              />

              <DetailsFormField
                label="Height"
                md={2}
                type="number"
                step="0.001"
                value={formData.height}
                onChange={(e) => handleFormChange('height', e.target.value)}
                placeholder="e.g. 3.000"
              />

              <DetailsFormField
                label="HS Code"
                md={4}
                type="text"
                value={formData.hs_code}
                onChange={(e) => handleFormChange('hs_code', e.target.value)}
                placeholder="e.g. 84714900"
              />

              <DetailsFormField
                label="Image URL"
                md={8}
                type="url"
                value={formData.image_url}
                onChange={(e) => handleFormChange('image_url', e.target.value)}
                placeholder="e.g. https://example.com/image.jpg"
              />

              <DetailsFormField
                label="Description"
                md={6}
                as="textarea"
                rows={2}
                value={formData.description}
                onChange={(e) => handleFormChange('description', e.target.value)}
                placeholder="Enter item description..."
              />

              <DetailsFormField
                label="Specification"
                md={6}
                as="textarea"
                rows={2}
                value={formData.specification}
                onChange={(e) => handleFormChange('specification', e.target.value)}
                placeholder="Enter item specifications..."
              />
            </Row>
          </Form>
        }
      >
        <DetailsField label="Item Name" value={details?.name} />
        <DetailsField label="SKU" value={details?.sku} fontMonospace />
        <DetailsField
          label="Category Path"
          value={
            details?.category?.name && details?.sub_category_detail?.name
              ? `${details.category.name} > ${details.sub_category_detail.name}`
              : details?.category?.name || details?.sub_category_detail?.name || '—'
          }
        />
        <DetailsField
          label="Base UoM"
          value={details?.base_uom_detail?.name ? `${details.base_uom_detail.name} ${details.base_uom_detail.symbol ? `(${details.base_uom_detail.symbol})` : ''}` : '—'}
          fontMonospace
        />
        <DetailsField
          label="Purchase UoM"
          value={details?.purchase_uom_detail?.name ? `${details.purchase_uom_detail.name} ${details.purchase_uom_detail.symbol ? `(${details.purchase_uom_detail.symbol})` : ''}` : '—'}
          fontMonospace
        />
        <DetailsField
          label="Sale UoM"
          value={details?.sale_uom_detail?.name ? `${details.sale_uom_detail.name} ${details.sale_uom_detail.symbol ? `(${details.sale_uom_detail.symbol})` : ''}` : '—'}
          fontMonospace
        />
        <DetailsField
          label="Inventory Account"
          value={renderAccountDetails(details?.inventory_account)}
        />
        <DetailsField
          label="COGS Account"
          value={renderAccountDetails(details?.cogs_account)}
        />
        <DetailsField
          label="Adjustment Account"
          value={renderAccountDetails(details?.adjustment_account)}
        />
        <DetailsField label="Barcode" value={details?.barcode} fontMonospace />
        <DetailsField label="Brand" value={details?.brand} />
        <DetailsField label="Manufacturer" value={details?.manufacturer} />
        <DetailsField label="HS Code" value={details?.hs_code} fontMonospace />
        <DetailsField
          label="Preferred Supplier"
          value={
            typeof details?.preferred_supplier === 'object'
              ? details?.preferred_supplier?.supplier_name
              : details?.preferred_supplier
          }
        />
        <DetailsField label="Min Stock Level" value={details?.min_stock_level || '0.000'} fontMonospace />
        <DetailsField label="Reorder Quantity" value={details?.reorder_qty || '0.000'} fontMonospace />
        <DetailsField
          label="Valuation Method Override"
          value={
            details?.valuation_method_override === 'WEIGHTED_AVG'
              ? 'Weighted Average'
              : details?.valuation_method_override === 'FIFO'
                ? 'FIFO'
                : 'System Default'
          }
        />
        <DetailsField
          label="Weight"
          value={details?.weight ? `${details.weight} ${details.weight_uom_detail?.symbol || ''}` : '—'}
          fontMonospace
        />
        <DetailsField
          label="Dimensions (L x W x H)"
          value={
            details?.length || details?.width || details?.height
              ? `${details.length || 0} x ${details.width || 0} x ${details.height || 0}`
              : '—'
          }
          fontMonospace
        />
        <DetailsField label="Status" xl={3} lg={4} sm={6}>
          <StatusBadge value={details?.is_active ? 'Active' : 'Inactive'} />
        </DetailsField>
        <DetailsField label="Type Flags" xl={12}>
          <div className="d-flex flex-wrap gap-2">
            {details?.is_stock_item && (
              <Badge bg="soft-primary" className="text-primary font-monospace">
                Stock Item
              </Badge>
            )}
            {details?.is_consumable && (
              <Badge bg="soft-secondary" className="text-secondary font-monospace">
                Consumable
              </Badge>
            )}
            {details?.is_service && (
              <Badge bg="soft-info" className="text-info font-monospace">
                Service
              </Badge>
            )}
            {details?.is_producible && (
              <Badge bg="soft-success" className="text-success font-monospace">
                Producible
              </Badge>
            )}
            {details?.is_tool && (
              <Badge bg="soft-warning" className="text-warning font-monospace">
                Tool
              </Badge>
            )}
            {details?.is_batch_tracked && (
              <Badge bg="soft-dark" className="text-dark font-monospace">
                Batch Tracked
              </Badge>
            )}
            {details?.is_serial_tracked && (
              <Badge bg="soft-danger" className="text-danger font-monospace">
                Serial Tracked
              </Badge>
            )}
          </div>
        </DetailsField>
        {details?.description && (
          <DetailsField label="Description" value={details.description} xl={12} fwSemibold={false} />
        )}
        {details?.specification && (
          <DetailsField label="Specification" value={details.specification} xl={12} fwSemibold={false} />
        )}
      </DetailsCard>

      {/* Stock position & availability (only stock-tracked items hold balances) */}
      {!isEditing && details?.is_stock_item && (
        <ItemStockPanel companyId={details?.company || searchParams.get('company') || ''} itemId={itemId} />
      )}

      {/* Tabbed Section */}
      {!isEditing && (
        <Row className="gy-3 mt-1">
          <Col xl={12}>
            <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'suppliers')}>
              <Card className="mb-0 overflow-hidden shadow-sm border-0">
                <CardTabs tabs={tabsConfig} activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'suppliers')} />

                <Tab.Content>
                  {uiPermissions.suppliers.canView && (
                    <Tab.Pane eventKey="suppliers" mountOnEnter unmountOnExit>
                      <ItemSuppliersTab
                        can={can}
                        suppliers={suppliers}
                        suppliersPagination={suppliersPagination}
                        suppliersLoading={suppliersLoading}
                        supplierColumns={supplierColumns}
                        supplierActions={supplierActions}
                        supplierPageSize={supplierPageSize}
                        supplierSearchText={supplierSearchText}
                        onSupplierSearchChange={setSupplierSearchText}
                        onSupplierPageChange={setSupplierPageNo}
                        onSupplierPageSizeChange={(size) => {
                          setSupplierPageSize(size)
                          setSupplierPageNo(1)
                        }}
                        setSelectedSupplierLink={setSelectedSupplierLink}
                        supplierModal={supplierModal}
                        itemId={itemId}
                      />
                    </Tab.Pane>
                  )}

                  {uiPermissions.uom.canView && (
                    <Tab.Pane eventKey="uom" mountOnEnter unmountOnExit>
                      <ItemUomsTab companyId={details?.company} isActive={activeTab === 'uom'} />
                    </Tab.Pane>
                  )}

                  {uiPermissions.uomConversion.canView && (
                    <Tab.Pane eventKey="uomConversion" mountOnEnter unmountOnExit>
                      <ItemUomConversionsTab companyId={details?.company} isActive={activeTab === 'uomConversion'} />
                    </Tab.Pane>
                  )}

                  {uiPermissions.serial.canView && (
                    <Tab.Pane eventKey="serial" mountOnEnter unmountOnExit>
                      <ItemSerialsTab companyId={details?.company} itemId={itemId} isActive={activeTab === 'serial'} />
                    </Tab.Pane>
                  )}

                  {uiPermissions.batch.canView && (
                    <Tab.Pane eventKey="batch" mountOnEnter unmountOnExit>
                      <ItemBatchesTab companyId={details?.company} itemId={itemId} isActive={activeTab === 'batch'} />
                    </Tab.Pane>
                  )}
                </Tab.Content>
              </Card>
            </Tab.Container>
            <style>{`
              .nav-segment {
                background-color: #f1f3f5 !important;
              }
              .hover-bg-white-subtle:hover {
                background-color: rgba(255, 255, 255, 0.6) !important;
                color: var(--bs-primary, #0d6efd) !important;
              }
              .transition-all {
                transition: all 0.25s ease-in-out;
              }
            `}</style>
          </Col>
        </Row>
      )}



      {/* Add / Edit Supplier linkage modal */}
      <SupplierLinkModal
        show={supplierModal.open}
        onHide={() => {
          supplierModal.hide()
          setSelectedSupplierLink(null)
        }}
        onSubmit={handleSupplierSubmit}
        supplierOptions={supplierOptions}
        supplierDropdown={supplierField.dropdownProps}
        editingRecord={selectedSupplierLink}
        submitting={submitting}
      />

      {/* Unlink Supplier confirmation modal */}
      <ActionConfirmModal
        show={deleteSupplierConfirm.open}
        onHide={() => {
          deleteSupplierConfirm.hide()
          setSelectedSupplierLink(null)
        }}
        onConfirm={handleDeleteSupplierLink}
        actionName="Remove Link"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Are you sure you want to remove the link to this supplier?"
        itemName={selectedSupplierLink?.supplier_name}
        submitting={submitting}
      />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ItemDetailsPage
