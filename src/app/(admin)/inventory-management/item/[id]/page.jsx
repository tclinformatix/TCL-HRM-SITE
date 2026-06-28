'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardHeader, Col, Row, Form, Badge, Tab, Nav } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import ModuleStateGuard from '@/components/ModuleStateGuard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemApi } from '../utils/itemApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import SupplierLinkModal from '../modals/SupplierLinkModal'
import { useItemSupplierTableConfig } from '../hooks/useItemSupplierTableConfig'
import useTabState from '@/hooks/useTabState'
import ItemSuppliersTab from '../components/ItemSuppliersTab'
import ItemUomsTab from '../components/ItemUomsTab'
import ItemUomConversionsTab from '../components/ItemUomConversionsTab'
import ItemSerialsTab from '../components/ItemSerialsTab'
import ItemBatchesTab from '../components/ItemBatchesTab'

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
  const [pageLoading, setPageLoading] = useState(true)
  const [suppliersLoading, setSuppliersLoading] = useState(false)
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

  // Options states
  const [categoryOptionsList, setCategoryOptionsList] = useState([])
  const [subCategoryOptionsList, setSubCategoryOptionsList] = useState([])
  const [uomOptionsList, setUomOptionsList] = useState([])
  const [valuationMethodOptionsList, setValuationMethodOptionsList] = useState([])
  const [warehouseOptionsList, setWarehouseOptionsList] = useState([])
  const [taxCodeOptionsList, setTaxCodeOptionsList] = useState([])
  const [supplierOptionsList, setSupplierOptionsList] = useState([])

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
      const utils = await itemApi.getUtils(companyId, categoryId)
      setCategoryOptionsList(utils.categories || [])
      setSubCategoryOptionsList(utils.sub_categories || [])
      setUomOptionsList(utils.uom || utils.uoms || [])
      setWarehouseOptionsList(utils.warehouses || utils.warehouse || [])
      setTaxCodeOptionsList(utils.tax_codes || utils.taxe_codes || [])
      setSupplierOptionsList(utils.suppliers || utils.supplier || [])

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

  const fetchSuppliers = useCallback(async () => {
    if (!itemId) return
    setSuppliersLoading(true)
    try {
      const data = await itemApi.listSuppliers(itemId)
      setSuppliers(data.results || [])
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
        is_service: !!data.is_service,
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

  useEffect(() => {
    loadDetails()
    fetchSuppliers()
  }, [loadDetails, fetchSuppliers])

  useEffect(() => {
    if (isEditing && details?.company && formData.category) {
      const fetchSubCategories = async () => {
        try {
          const utils = await itemApi.getUtils(details.company, formData.category)
          setSubCategoryOptionsList(utils.sub_categories || [])
        } catch (err) {
          console.error('Failed to load sub-categories:', err)
        }
      }
      fetchSubCategories()
    }
  }, [isEditing, details?.company, formData.category])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/item?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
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
        is_service: !!details.is_service,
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
      fetchSuppliers()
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
      fetchSuppliers()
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
      fetchSuppliers()
      loadDetails() // Preferred supplier is also displayed in details overview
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
  const categoryOptions = useOpt(categoryOptionsList, 'id', 'name')
  const subCategoryOptions = useOpt(subCategoryOptionsList, 'id', 'name')
  const uomOptions = useOpt(uomOptionsList, 'id', (u) => `${u.name} (${u.symbol})`)
  const warehouseOptions = useOpt(warehouseOptionsList, 'id', 'name')
  const taxCodeOptions = useOpt(taxCodeOptionsList, 'id', 'name')
  const supplierOptions = useOpt(supplierOptionsList, 'id', (s) => s.supplier_name || s.name || '')

  // Table Configuration for Linked Suppliers
  const { supplierColumns, supplierActions } = useItemSupplierTableConfig({
    can,
    handleTogglePreferredSupplier,
    setSelectedSupplierLink,
    supplierModal,
    deleteSupplierConfirm,
  })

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
        title={details?.name || 'Item Details'}
        subTitle={details?.sku}
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update}
        editLabel="Edit Item"
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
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
        canDelete={can.delete}
        showDelete={details?.is_active}
        canHistory={can.auditView}
        onDelete={() => itemApi.delete(itemId)}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => itemApi.getHistory(itemId)}
        historyModelName={`Item: ${details?.name || ''}`}
        deleteTitle="Delete Item"
        deleteMessage="Are you sure you want to permanently delete this item?"
        deleteItemName={details?.name}
        deleteLabel="Delete Item"
      />

      {/* Specifications & Properties layout */}
      <DetailsCard
        title="Item Specifications"
        isEditing={isEditing}
        editContent={
          <Form onSubmit={handleSubmitEdit}>
            <Row className="g-3">
              <Col md={12}>
                <h6 className="text-primary border-bottom pb-1">Core Information</h6>
              </Col>

              <Col md={12}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">
                    Item Name <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control type="text" value={formData.name} onChange={(e) => handleFormChange('name', e.target.value)} required />
                </Form.Group>
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Category"
                  required
                  options={categoryOptions}
                  value={formData.category}
                  onChange={(e) => {
                    const catId = e.target.value
                    handleFormChange('category', catId)
                    handleFormChange('sub_category', '')
                  }}
                  placeholder="Select category..."
                  showIcon={false}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Sub Category"
                  required
                  options={subCategoryOptions}
                  value={formData.sub_category}
                  onChange={(e) => handleFormChange('sub_category', e.target.value)}
                  placeholder="Select sub category..."
                  showIcon={false}
                  disabled={!formData.category}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Base UOM"
                  required
                  options={uomOptions}
                  value={formData.base_uom}
                  onChange={(e) => handleFormChange('base_uom', e.target.value)}
                  placeholder="Select base UOM..."
                  showIcon={false}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Purchase UOM"
                  required
                  options={uomOptions}
                  value={formData.purchase_uom}
                  onChange={(e) => handleFormChange('purchase_uom', e.target.value)}
                  placeholder="Select purchase UOM..."
                  showIcon={false}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Sale UOM"
                  required
                  options={uomOptions}
                  value={formData.sale_uom}
                  onChange={(e) => handleFormChange('sale_uom', e.target.value)}
                  placeholder="Select sale UOM..."
                  showIcon={false}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Valuation Method Override"
                  options={valuationMethodOptionsList}
                  value={formData.valuation_method_override}
                  onChange={(e) => handleFormChange('valuation_method_override', e.target.value)}
                  placeholder="System Default"
                  showIcon={false}
                />
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Default Warehouse"
                  options={warehouseOptions}
                  value={formData.default_warehouse}
                  onChange={(e) => handleFormChange('default_warehouse', e.target.value)}
                  placeholder="Select warehouse..."
                  showIcon={false}
                />
              </Col>

              {/* Type Flags */}
              <Col md={12} className="mt-4">
                <h6 className="text-primary border-bottom pb-1">
                  Type Flags & Tracking <span className="text-danger">*</span>
                </h6>
              </Col>

              <Col md={12} className="d-flex flex-wrap gap-4 py-2">
                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-stock-item"
                    label="Is Stock Item"
                    checked={formData.is_stock_item}
                    onChange={(e) => handleFormChange('is_stock_item', e.target.checked)}
                  />
                </Form.Group>

                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-consumable"
                    label="Is Consumable"
                    checked={formData.is_consumable}
                    onChange={(e) => handleFormChange('is_consumable', e.target.checked)}
                  />
                </Form.Group>

                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-service"
                    label="Is Service"
                    checked={formData.is_service}
                    onChange={(e) => handleFormChange('is_service', e.target.checked)}
                  />
                </Form.Group>

                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-producible"
                    label="Is Producible"
                    checked={formData.is_producible}
                    onChange={(e) => handleFormChange('is_producible', e.target.checked)}
                  />
                </Form.Group>

                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="edit-is-tool"
                    label="Is Tool"
                    checked={formData.is_tool}
                    onChange={(e) => handleFormChange('is_tool', e.target.checked)}
                  />
                </Form.Group>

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

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Min Stock Level</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={formData.min_stock_level}
                    onChange={(e) => handleFormChange('min_stock_level', e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Reorder Quantity</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={formData.reorder_qty}
                    onChange={(e) => handleFormChange('reorder_qty', e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <UniversalSearchableDropdown
                  label="Default Tax Code"
                  options={taxCodeOptions}
                  value={formData.default_tax_code}
                  onChange={(e) => handleFormChange('default_tax_code', e.target.value)}
                  placeholder="Select tax code..."
                  showIcon={false}
                />
              </Col>

              {/* Catalogue Details */}
              <Col md={12} className="mt-4">
                <h6 className="text-primary border-bottom pb-1">Rich Catalogue (Optional)</h6>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Brand</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.brand}
                    onChange={(e) => handleFormChange('brand', e.target.value)}
                    placeholder="e.g. Samsung"
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Manufacturer</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.manufacturer}
                    onChange={(e) => handleFormChange('manufacturer', e.target.value)}
                    placeholder="e.g. Samsung Electronics"
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Barcode</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => handleFormChange('barcode', e.target.value)}
                    placeholder="e.g. 880608..."
                  />
                </Form.Group>
              </Col>

              <Col md={3}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Weight</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={formData.weight}
                    onChange={(e) => handleFormChange('weight', e.target.value)}
                    placeholder="e.g. 1.500"
                  />
                </Form.Group>
              </Col>

              <Col md={3}>
                <UniversalSearchableDropdown
                  label="Weight UOM"
                  options={uomOptions}
                  value={formData.weight_uom}
                  onChange={(e) => handleFormChange('weight_uom', e.target.value)}
                  placeholder="Select weight UOM..."
                  showIcon={false}
                />
              </Col>

              <Col md={2}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Length</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={formData.length}
                    onChange={(e) => handleFormChange('length', e.target.value)}
                    placeholder="e.g. 10.000"
                  />
                </Form.Group>
              </Col>

              <Col md={2}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Width</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={formData.width}
                    onChange={(e) => handleFormChange('width', e.target.value)}
                    placeholder="e.g. 5.000"
                  />
                </Form.Group>
              </Col>

              <Col md={2}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Height</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    value={formData.height}
                    onChange={(e) => handleFormChange('height', e.target.value)}
                    placeholder="e.g. 3.000"
                  />
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">HS Code</Form.Label>
                  <Form.Control
                    type="text"
                    value={formData.hs_code}
                    onChange={(e) => handleFormChange('hs_code', e.target.value)}
                    placeholder="e.g. 84714900"
                  />
                </Form.Group>
              </Col>

              <Col md={8}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Image URL</Form.Label>
                  <Form.Control
                    type="url"
                    value={formData.image_url}
                    onChange={(e) => handleFormChange('image_url', e.target.value)}
                    placeholder="e.g. https://example.com/image.jpg"
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={formData.description}
                    onChange={(e) => handleFormChange('description', e.target.value)}
                    placeholder="Enter item description..."
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label className="text-muted fs-12 mb-1">Specification</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={formData.specification}
                    onChange={(e) => handleFormChange('specification', e.target.value)}
                    placeholder="Enter item specifications..."
                  />
                </Form.Group>
              </Col>
            </Row>
          </Form>
        }
      >
        <DetailsField label="SKU" value={details?.sku} fontMonospace />
        <DetailsField label="Item Name" value={details?.name} />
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
          label="Inherited Inventory Account"
          value={details?.category?.inventory_account_name || '—'}
        />
        <DetailsField
          label="Inherited COGS Account"
          value={details?.category?.cogs_account_name || '—'}
        />
        <DetailsField
          label="Inherited Adjustment Account"
          value={details?.category?.adjustment_account_name || '—'}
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
          <Badge bg={details?.is_active ? 'soft-success' : 'soft-danger'} className={details?.is_active ? 'text-success' : 'text-danger'}>
            {details?.is_active ? 'Active' : 'Inactive'}
          </Badge>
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

      {/* Tabbed Section */}
      {!isEditing && (
        <Row className="gy-3 mt-1">
          <Col xl={12}>
            <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'suppliers')}>
              <Card className="mb-0 overflow-hidden shadow-sm border-0">
                <CardHeader className="p-3 border-bottom bg-white d-flex align-items-center justify-content-between">
                  <Nav className="nav-segment bg-light rounded-pill p-1 border-0 d-inline-flex gap-1">
                    {uiPermissions.suppliers.canView && (
                      <Nav.Item>
                        <Nav.Link
                          eventKey="suppliers"
                          className={`px-3 py-1.5 fs-13 fw-semibold rounded-pill transition-all d-inline-flex align-items-center gap-2 border-0 ${
                            activeTab === 'suppliers'
                              ? 'bg-white text-primary shadow-sm'
                              : 'text-secondary bg-transparent hover-bg-white-subtle'
                          }`}
                        >
                          <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16" />
                          Linked Suppliers
                          <Badge
                            bg={activeTab === 'suppliers' ? 'primary' : 'secondary'}
                            className={`ms-1 rounded-pill px-2 py-0.5 fs-10 ${
                              activeTab === 'suppliers' ? 'bg-primary text-white' : 'bg-secondary-subtle text-dark'
                            }`}
                          >
                            {suppliers.length}
                          </Badge>
                        </Nav.Link>
                      </Nav.Item>
                    )}
                    {uiPermissions.uom.canView && (
                      <Nav.Item>
                        <Nav.Link
                          eventKey="uom"
                          className={`px-3 py-1.5 fs-13 fw-semibold rounded-pill transition-all d-inline-flex align-items-center gap-2 border-0 ${
                            activeTab === 'uom'
                              ? 'bg-white text-primary shadow-sm'
                              : 'text-secondary bg-transparent hover-bg-white-subtle'
                          }`}
                        >
                          <IconifyIcon icon="solar:scale-broken" className="fs-16" />
                          Unit of Measurement
                        </Nav.Link>
                      </Nav.Item>
                    )}
                    {uiPermissions.uomConversion.canView && (
                      <Nav.Item>
                        <Nav.Link
                          eventKey="uomConversion"
                          className={`px-3 py-1.5 fs-13 fw-semibold rounded-pill transition-all d-inline-flex align-items-center gap-2 border-0 ${
                            activeTab === 'uomConversion'
                              ? 'bg-white text-primary shadow-sm'
                              : 'text-secondary bg-transparent hover-bg-white-subtle'
                          }`}
                        >
                          <IconifyIcon icon="solar:transfer-horizontal-broken" className="fs-16" />
                          UOM Conversion
                        </Nav.Link>
                      </Nav.Item>
                    )}
                    {uiPermissions.serial.canView && (
                      <Nav.Item>
                        <Nav.Link
                          eventKey="serial"
                          className={`px-3 py-1.5 fs-13 fw-semibold rounded-pill transition-all d-inline-flex align-items-center gap-2 border-0 ${
                            activeTab === 'serial'
                              ? 'bg-white text-primary shadow-sm'
                              : 'text-secondary bg-transparent hover-bg-white-subtle'
                          }`}
                        >
                          <IconifyIcon icon="solar:barcode-broken" className="fs-16" />
                          Serial Numbers
                        </Nav.Link>
                      </Nav.Item>
                    )}
                    {uiPermissions.batch.canView && (
                      <Nav.Item>
                        <Nav.Link
                          eventKey="batch"
                          className={`px-3 py-1.5 fs-13 fw-semibold rounded-pill transition-all d-inline-flex align-items-center gap-2 border-0 ${
                            activeTab === 'batch'
                              ? 'bg-white text-primary shadow-sm'
                              : 'text-secondary bg-transparent hover-bg-white-subtle'
                          }`}
                        >
                          <IconifyIcon icon="solar:box-broken" className="fs-16" />
                          Batches
                        </Nav.Link>
                      </Nav.Item>
                    )}
                  </Nav>
                </CardHeader>

                <Tab.Content>
                  {uiPermissions.suppliers.canView && (
                    <Tab.Pane eventKey="suppliers" mountOnEnter unmountOnExit>
                      <ItemSuppliersTab
                        can={can}
                        suppliers={suppliers}
                        suppliersLoading={suppliersLoading}
                        supplierColumns={supplierColumns}
                        supplierActions={supplierActions}
                        setSelectedSupplierLink={setSelectedSupplierLink}
                        supplierModal={supplierModal}
                      />
                    </Tab.Pane>
                  )}

                  {uiPermissions.uom.canView && (
                    <Tab.Pane eventKey="uom" mountOnEnter unmountOnExit>
                      <ItemUomsTab companyId={details?.company} />
                    </Tab.Pane>
                  )}

                  {uiPermissions.uomConversion.canView && (
                    <Tab.Pane eventKey="uomConversion" mountOnEnter unmountOnExit>
                      <ItemUomConversionsTab companyId={details?.company} />
                    </Tab.Pane>
                  )}

                  {uiPermissions.serial.canView && (
                    <Tab.Pane eventKey="serial" mountOnEnter unmountOnExit>
                      <ItemSerialsTab companyId={details?.company} itemId={itemId} />
                    </Tab.Pane>
                  )}

                  {uiPermissions.batch.canView && (
                    <Tab.Pane eventKey="batch" mountOnEnter unmountOnExit>
                      <ItemBatchesTab companyId={details?.company} itemId={itemId} />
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
