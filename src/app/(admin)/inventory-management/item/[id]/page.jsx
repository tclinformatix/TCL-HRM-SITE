'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import TableView from '@/components/TableView'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { itemApi } from '../utils/itemApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import SupplierLinkModal from '../modals/SupplierLinkModal'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'

const ItemDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const itemId = params?.id

  const recordHistory = useModal()
  const supplierModal = useModal()
  const deleteSupplierConfirm = useModal()
  const deleteModal = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    item: ['view', 'create', 'update', 'delete', 'audit-view'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('item', 'view'),
      create: hasPermission('item', 'create'),
      update: hasPermission('item', 'update'),
      delete: hasPermission('item', 'delete'),
      auditView: hasPermission('item', 'audit-view'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [suppliers, setSuppliers] = useState([])
  const [pageLoading, setPageLoading] = useState(true)
  const [suppliersLoading, setSuppliersLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [apiError, setApiError] = useState(null)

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
    if (!formData.name.trim() || !formData.sub_category || !formData.base_uom) {
      showToast('Please fill out all required fields.', 'warning')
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

  const handleDeleteConfirm = useCallback(async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await itemApi.delete(itemId)
      deleteModal.hide()
      showToast('Item deleted successfully.', 'success')
      const defaultCompany = details?.company || searchParams.get('company') || ''
      router.push(`/inventory-management/item?company=${defaultCompany}`)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }, [itemId, deleteModal, router, details?.company, searchParams])

  // Option lists constructed using useOpt
  const categoryOptions = useOpt(categoryOptionsList, 'id', 'name')
  const subCategoryOptions = useOpt(subCategoryOptionsList, 'id', 'name')
  const uomOptions = useOpt(uomOptionsList, 'id', (u) => `${u.name} (${u.symbol})`)
  const warehouseOptions = useOpt(warehouseOptionsList, 'id', 'name')
  const taxCodeOptions = useOpt(taxCodeOptionsList, 'id', 'name')
  const supplierOptions = useOpt(supplierOptionsList, 'id', (s) => s.supplier_name || s.name || '')

  // Table Configuration for Linked Suppliers
  const supplierColumns = useMemo(
    () => [
      {
        key: 'is_preferred',
        label: 'Preferred',
        width: 80,
        align: 'center',
        render: (value, record) => (
          <div
            onClick={(e) => {
              e.stopPropagation()
              handleTogglePreferredSupplier(record)
            }}
            style={{ cursor: can.update ? 'pointer' : 'default' }}>
            <IconifyIcon icon={value ? 'solar:star-bold' : 'solar:star-broken'} className={`fs-18 ${value ? 'text-warning' : 'text-muted'}`} />
          </div>
        ),
      },
      {
        key: 'supplier_name',
        label: 'Supplier Name',
        width: 250,
        render: (value) => <div className="fw-semibold text-dark fs-13">{value || '—'}</div>,
      },
      {
        key: 'supplier_sku',
        label: 'Supplier SKU',
        width: 150,
        render: (value) => <span className="font-monospace text-muted fs-12">{value || '—'}</span>,
      },
      {
        key: 'last_purchase_price',
        label: 'Last Purchase Price',
        width: 150,
        align: 'end',
        render: (value) => <span className="font-monospace text-dark fs-12">{value ? Number(value).toFixed(2) : '—'}</span>,
      },
      {
        key: 'lead_time_days',
        label: 'Lead Time (Days)',
        width: 120,
        align: 'center',
        render: (value) => (
          <Badge bg="light" className="text-dark border-light-subtle rounded-pill font-monospace">
            {value != null ? value : '—'}
          </Badge>
        ),
      },
    ],
    [can.update],
  )

  const supplierActions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => can.update,
        onClick: (record) => {
          setSelectedSupplierLink(record)
          supplierModal.show()
        },
      },
      {
        key: 'delete',
        label: 'Remove Link',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: (record) => {
          setSelectedSupplierLink(record)
          deleteSupplierConfirm.show()
        },
      },
    ],
    [can.update, can.delete],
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
            loadDetails()
            fetchSuppliers()
          }}
        />
      )
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent subName="Inventory Management" title="Item Details" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
    )
  }

  return (
    <PageAccessGuard featureName="item" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit Item' : 'Item Details'} />

      {/* Header and main actions */}
      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.name}` : details?.name || 'Item Details'}</h5>
                <small className="text-muted font-monospace">{details?.sku}</small>
              </div>
            </div>

            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {can.update && (
                    <AppButton
                      variant="soft-warning"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={() => setIsEditing(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                      Edit Item
                    </AppButton>
                  )}
                  {can.delete && details?.is_active && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={deleteModal.show}>
                      <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                      Delete Item
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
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
                    {submitting ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:diskette-broken" className="fs-16" />}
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

      {/* Specifications & Properties layout */}
      <Row className="g-3">
        <Col xl={12}>
          <Card className="h-100">
            <CardHeader className="py-2 border-bottom">
              <h6 className="mb-0">Item Specifications</h6>
            </CardHeader>
            <CardBody className="p-3">
              {!isEditing ? (
                /* High-Density Overview/Metadata Grid */
                <Row className="gy-3 gx-3">
                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">SKU</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.sku || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Item Name</span>
                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Category</span>
                    <span className="text-dark fw-semibold fs-13">
                      {details?.category?.name ? `${details.category.name} (${details.category.code})` : '—'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Sub-category</span>
                    <span className="text-dark fw-semibold fs-13">{details?.sub_category_detail?.name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                    <span className="text-dark fw-semibold fs-13">{details?.company_name || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Base UOM</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">
                      {details?.base_uom_detail?.name || '—'} {details?.base_uom_detail?.symbol ? `(${details.base_uom_detail.symbol})` : ''}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Purchase UOM</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">
                      {details?.purchase_uom_detail?.name || '—'}{' '}
                      {details?.purchase_uom_detail?.symbol ? `(${details.purchase_uom_detail.symbol})` : ''}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Sale UOM</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">
                      {details?.sale_uom_detail?.name || '—'} {details?.sale_uom_detail?.symbol ? `(${details.sale_uom_detail.symbol})` : ''}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Barcode</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.barcode || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Brand</span>
                    <span className="text-dark fw-semibold fs-13">{details?.brand || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Manufacturer</span>
                    <span className="text-dark fw-semibold fs-13">{details?.manufacturer || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">HS Code</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.hs_code || '—'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Preferred Supplier</span>
                    <span className="text-dark fw-semibold fs-13">
                      {typeof details?.preferred_supplier === 'object'
                        ? details?.preferred_supplier?.supplier_name || '—'
                        : details?.preferred_supplier || '—'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Min Stock Level</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.min_stock_level || '0.000'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Reorder Quantity</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.reorder_qty || '0.000'}</span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Valuation Method Override</span>
                    <span className="text-dark fw-semibold fs-13">
                      {details?.valuation_method_override === 'WEIGHTED_AVG'
                        ? 'Weighted Average'
                        : details?.valuation_method_override === 'FIFO'
                          ? 'FIFO'
                          : 'System Default'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Weight</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">
                      {details?.weight ? `${details.weight} ${details.weight_uom_detail?.symbol || ''}` : '—'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Dimensions (L x W x H)</span>
                    <span className="text-dark fw-semibold fs-13 font-monospace">
                      {details?.length || details?.width || details?.height
                        ? `${details.length || 0} x ${details.width || 0} x ${details.height || 0}`
                        : '—'}
                    </span>
                  </Col>

                  <Col xl={3} lg={4} sm={6}>
                    <span className="text-muted fs-12 mb-1 d-block">Status</span>
                    <Badge bg={details?.is_active ? 'soft-success' : 'soft-danger'} className={details?.is_active ? 'text-success' : 'text-danger'}>
                      {details?.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </Col>

                  <Col xl={12}>
                    <span className="text-muted fs-12 mb-1 d-block">Type Flags</span>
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
                  </Col>

                  {details?.description && (
                    <Col xl={12}>
                      <span className="text-muted fs-12 mb-1 d-block">Description</span>
                      <span className="text-dark fs-13">{details.description}</span>
                    </Col>
                  )}

                  {details?.specification && (
                    <Col xl={12}>
                      <span className="text-muted fs-12 mb-1 d-block">Specification</span>
                      <span className="text-dark fs-13">{details.specification}</span>
                    </Col>
                  )}
                </Row>
              ) : (
                /* Editable Form Grid */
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
                      <h6 className="text-primary border-bottom pb-1">Type Flags & Tracking</h6>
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
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>

      {/* Linked Suppliers Section */}
      {!isEditing && (
        <Row className="gy-3 mt-1">
          <Col xl={12}>
            <Card>
              <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
                <h6 className="mb-0">Linked Suppliers</h6>
                {(can.create || can.update) && (
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    className="d-inline-flex align-items-center gap-1"
                    onClick={() => {
                      setSelectedSupplierLink(null)
                      supplierModal.show()
                    }}>
                    <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                    Link Supplier
                  </AppButton>
                )}
              </CardHeader>
              <CardBody className="p-3">
                <TableView
                  data={suppliers}
                  columns={supplierColumns}
                  actions={supplierActions}
                  loading={suppliersLoading}
                  emptyText="No suppliers linked to this item."
                  bordered
                />
              </CardBody>
            </Card>
          </Col>
        </Row>
      )}

      {/* Item Audit Trail history modal */}
      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => itemApi.getHistory(itemId)}
        modelName={`Item: ${details?.name || ''}`}
      />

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

      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleDeleteConfirm}
        title="Delete Item"
        message="Are you sure you want to permanently delete this item?"
        itemName={details?.name}
        submitting={deleting}
        error={deleteError}
      />
    </PageAccessGuard>
  )
}

export default ItemDetailsPage
