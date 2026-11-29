'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import ModalActions from '@/components/modals/ModalActions'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CreatableSearchSelect from '@/components/form/CreatableSearchSelect'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { itemApi } from '../utils/itemApi'
import CreateCategoryModal from '../../item-category/modals/CreateCategoryModal'

const CHECKBOX_TYPE_FLAG_OPTIONS = [
  { key: 'is_producible', label: 'Producible' },
  { key: 'is_tool', label: 'Tool' },
]

const CreateItemModal = ({
  show,
  onHide,
  onSubmit,
  company,
  categoryOptions = [],
  categoryDropdown = {},
  uomOptions = [],
  uomDropdown = {},
  valuationMethodOptions = [],
  warehouseOptions = [],
  warehouseDropdown = {},
  taxCodeOptions = [],
  taxCodeDropdown = {},
  submitting = false,
  initialFilters = {},
  canCreateCategory = false,
  canCreateSubCategory = false,
  categoryAccountOptions = [],
  categoryAccountDropdown = {},
  onCreateCategory,
  onCreateSubCategory,
  creatingCategory = false,
}) => {
  const [formData, setFormData] = useState({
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
  })

  const [subCategoryList, setSubCategoryList] = useState([])
  const [createdCategoryOptions, setCreatedCategoryOptions] = useState([])

  // Sub-categories of the chosen category: paginated + server-searchable.
  const subCategoryField = useUtilsOptions(itemApi.getUtils, 'sub_categories', {
    params: { company_id: company, category_id: formData.category },
    enabled: !!show && !!company && !!formData.category,
    labelKey: 'name',
  })
  const loadingSubCategories = subCategoryField.loading

  useEffect(() => {
    if (!show) {
      setSubCategoryList([])
      setCreatedCategoryOptions([])
    }
  }, [show])

  const mergedCategoryOptions = React.useMemo(() => {
    const seen = new Set()
    return [...createdCategoryOptions, ...categoryOptions].filter((option) => {
      const value = String(option?.value ?? '')
      if (!value || seen.has(value)) return false
      seen.add(value)
      return true
    })
  }, [categoryOptions, createdCategoryOptions])
  // Sub-categories created from this modal first, then the fetched page.
  const filteredSubCategories = React.useMemo(() => {
    const seen = new Set()
    return [
      ...subCategoryList.map((item) => ({ value: String(item.id), label: item.name })),
      ...subCategoryField.options,
    ].filter((option) => {
      if (!option.value || seen.has(option.value)) return false
      seen.add(option.value)
      return true
    })
  }, [subCategoryList, subCategoryField.options])

  useEffect(() => {
    if (show) {
      setFormData({
        name: '',
        category: initialFilters?.category_id || '',
        sub_category: initialFilters?.sub_category_id || '',
        base_uom: '',
        purchase_uom: '',
        sale_uom: '',
        is_stock_item: initialFilters?.is_stock_item === 'true',
        is_consumable: false,
        is_service: initialFilters?.is_stock_item !== 'true' && initialFilters?.is_service === 'true',
        is_producible: initialFilters?.is_producible === 'true',
        is_tool: initialFilters?.is_tool === 'true',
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
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleItemTypeChange = (type) => {
    setFormData((prev) => ({
      ...prev,
      is_stock_item: type === 'stock',
      is_service: type === 'service',
    }))
  }

  const toCategoryOption = (item) => {
    const id = item?.id ?? item?.pk
    if (id === undefined || id === null) return null
    return {
      value: String(id),
      label: item?.code ? `${item.name} (${item.code})` : item?.name || String(id),
    }
  }

  const toSubCategoryItem = (item, fallback = {}) => {
    const id = item?.id ?? item?.pk
    if (id === undefined || id === null) return null
    return {
      ...item,
      id,
      name: item?.name || fallback.name || String(id),
      category: item?.category ?? fallback.category,
    }
  }

  const handleCategoryCreated = async (payload, onCreated) => {
    if (typeof onCreateCategory !== 'function') return
    const created = await onCreateCategory(payload)
    const option = toCategoryOption(created)
    if (!option) return

    setCreatedCategoryOptions((prev) => [option, ...prev.filter((item) => item.value !== option.value)])
    setSubCategoryList([])
    setFormData((prev) => ({
      ...prev,
      category: option.value,
      sub_category: '',
    }))
    onCreated(option.value)
  }

  const handleSubCategoryCreated = async ({ name }) => {
    if (typeof onCreateSubCategory !== 'function') return null
    const payload = {
      category: formData.category,
      name,
    }
    const created = await onCreateSubCategory(payload)
    const item = toSubCategoryItem(created, payload)
    if (!item) throw new Error('Failed to create item subcategory.')

    const subCategoryId = String(item.id)
    const categoryId = String(item?.category?.id ?? item?.category ?? payload.category ?? formData.category ?? '')

    if (categoryId === String(formData.category)) {
      setSubCategoryList((prev) => [item, ...prev.filter((subCategory) => String(subCategory.id) !== subCategoryId)])
    } else {
      setSubCategoryList([item])
    }

    setFormData((prev) => ({
      ...prev,
      category: categoryId || prev.category,
      sub_category: subCategoryId,
    }))
    return subCategoryId
  }

  const hasTypeFlag =
    formData.is_stock_item ||
    formData.is_service ||
    CHECKBOX_TYPE_FLAG_OPTIONS.some(({ key }) => formData[key])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({
      company,
      name: formData.name.trim(),
      sub_category: formData.sub_category || null,
      base_uom: formData.base_uom || null,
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
      weight: formData.weight.trim() ? String(formData.weight) : null,
      weight_uom: formData.weight_uom || null,
      length: formData.length.trim() ? String(formData.length) : null,
      width: formData.width.trim() ? String(formData.width) : null,
      height: formData.height.trim() ? String(formData.height) : null,
      hs_code: formData.hs_code.trim() || null,
      default_tax_code: formData.default_tax_code || null,
      image_url: formData.image_url.trim() || null,
      default_warehouse: formData.default_warehouse || null,
      valuation_method_override: formData.valuation_method_override || null,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>Create Item</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body style={{ maxHeight: 'calc(100vh - 200px)' }}>
          <Row className="g-3">
            {/* Core Info */}
            <Col md={12}>
              <h6 className="text-primary border-bottom">Core Information</h6>
            </Col>

            <Col lg={6}>
              <CreatableSearchSelect
                label="Category"
                required
                name="category"
                {...categoryDropdown}
                options={mergedCategoryOptions}
                value={formData.category}
                onChange={(e) => {
                  const catId = e.target.value
                  handleChange('category', catId)
                  handleChange('sub_category', '')
                }}
                placeholder="Select category..."
                showIcon={false}
                canCreate={canCreateCategory}
                createTitle="New Item Category"
                addButtonTitle="Create category"
                entityLabel="category"
                renderCreateModal={({ show: showCategory, onClose, onCreated }) => (
                  <>
                    <div
                      aria-hidden="true"
                      style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 1054,
                        background: 'rgba(0, 0, 0, 0.38)',
                        pointerEvents: 'none',
                      }}
                    />
                    <CreateCategoryModal
                      show={showCategory}
                      onHide={onClose}
                      onSubmit={(payload) => handleCategoryCreated(payload, onCreated)}
                      company={company}
                      parentCategoryOptions={mergedCategoryOptions}
                      parentCategoryDropdown={categoryDropdown}
                      valuationMethodOptions={valuationMethodOptions}
                      accountOptions={categoryAccountOptions}
                      accountDropdown={categoryAccountDropdown}
                      submitting={creatingCategory}
                    />
                  </>
                )}
              />
            </Col>

            <Col lg={6}>
              <CreatableSearchSelect
                label="Sub Category"
                required
                name="sub_category"
                {...subCategoryField.dropdownProps}
                options={filteredSubCategories}
                value={formData.sub_category}
                onChange={(e) => {
                  handleChange('sub_category', e.target.value)
                }}
                placeholder="Select sub category..."
                showIcon={false}
                loading={loadingSubCategories}
                disabled={!formData.category}
                canCreate={canCreateSubCategory}
                createTitle="New Item Subcategory"
                addButtonTitle="Create subcategory"
                entityLabel="subcategory"
                fields={[{ name: 'name', label: 'Name', placeholder: 'e.g. Raw Materials', required: true }]}
                onCreate={handleSubCategoryCreated}
              />
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Item Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. 10mm Steel Rod"
                  required
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <UniversalSearchableDropdown
                label="Base UOM"
                required
                {...uomDropdown}
                options={uomOptions}
                value={formData.base_uom}
                onChange={(e) => {
                  const val = e.target.value
                  handleChange('base_uom', val)
                  // Auto fill other UOMs if empty
                  if (!formData.purchase_uom) handleChange('purchase_uom', val)
                  if (!formData.sale_uom) handleChange('sale_uom', val)
                }}
                placeholder="Select base UOM..."
                showIcon={false}
              />
            </Col>

            <Col lg={4}>
              <UniversalSearchableDropdown
                label="Purchase UOM"
                required
                {...uomDropdown}
                options={uomOptions}
                value={formData.purchase_uom}
                onChange={(e) => handleChange('purchase_uom', e.target.value)}
                placeholder="Select purchase UOM..."
                showIcon={false}
              />
            </Col>

            <Col lg={4}>
              <UniversalSearchableDropdown
                label="Sale UOM"
                required
                {...uomDropdown}
                options={uomOptions}
                value={formData.sale_uom}
                onChange={(e) => handleChange('sale_uom', e.target.value)}
                placeholder="Select sale UOM..."
                showIcon={false}
              />
            </Col>

            <Col lg={4}>
              <UniversalSearchableDropdown
                label="Valuation Method Override"
                options={valuationMethodOptions}
                value={formData.valuation_method_override}
                onChange={(e) => handleChange('valuation_method_override', e.target.value)}
                placeholder="System Default"
                showIcon={false}
              />
            </Col>

            <Col lg={4}>
              <UniversalSearchableDropdown
                label="Default Warehouse"
                {...warehouseDropdown}
                options={warehouseOptions}
                value={formData.default_warehouse}
                onChange={(e) => handleChange('default_warehouse', e.target.value)}
                placeholder="Select warehouse..."
                showIcon={false}
              />
            </Col>

            <Col lg={4} className="d-flex align-items-center">
              <Form.Group className="w-100">
                <Form.Label className="d-block mb-1">&nbsp;</Form.Label>
                <Form.Check
                  type="switch"
                  id="create-is-consumable"
                  label="Consumable"
                  checked={formData.is_consumable}
                  onChange={(e) => handleChange('is_consumable', e.target.checked)}
                />
              </Form.Group>
            </Col>

            {/* Type Flags */}
            <Col md={12} lg={7} className="mt-4">
              <h6 className="text-primary border-bottom mt-1">
                Type Flags <span className="text-danger">*</span>
              </h6>

              <div className={`rounded-3 p-3 mt-2 border ${hasTypeFlag ? 'bg-light' : 'bg-danger-subtle'}`}>
                <div className="d-flex flex-wrap align-items-start gap-5">
                  <div className="d-flex flex-column gap-2" role="radiogroup" aria-label="Item type">
                    <Form.Check
                      type="radio"
                      name="create-item-type"
                      id="create-is-stock-item"
                      label="Stock Item"
                      className="mb-0"
                      checked={formData.is_stock_item}
                      readOnly
                      onClick={() => handleItemTypeChange(formData.is_stock_item ? null : 'stock')}
                    />
                    <Form.Check
                      type="radio"
                      name="create-item-type"
                      id="create-is-service"
                      label="Service"
                      className="mb-0"
                      checked={formData.is_service}
                      readOnly
                      onClick={() => handleItemTypeChange(formData.is_service ? null : 'service')}
                    />
                  </div>

                  <div className="d-flex flex-column gap-2">
                    {CHECKBOX_TYPE_FLAG_OPTIONS.map(({ key, label }) => {
                      const checked = formData[key]
                      return (
                        <Form.Check
                          key={key}
                          type="checkbox"
                          id={`create-${key.replaceAll('_', '-')}`}
                          label={label}
                          className="mb-0"
                          checked={checked}
                          onChange={(e) => handleChange(key, e.target.checked)}
                          aria-label={label}
                        />
                      )
                    })}
                  </div>
                </div>

                {!hasTypeFlag && (
                  <div className="d-flex align-items-end gap-2 text-danger small fw-semibold mt-3">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                    <span>Choose at least one type flag before creating the item.</span>
                  </div>
                )}
              </div>
            </Col>

            {/* Tracking */}
            <Col md={12} lg={5} className="mt-4">
              <h6 className="text-primary border-bottom pb-1">Tracking</h6>

              <div className="bg-light border rounded-3 p-3 mt-2 d-flex flex-column gap-2">
                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="create-is-batch-tracked"
                    label="Is Batch Tracked"
                    checked={formData.is_batch_tracked}
                    onChange={(e) => handleChange('is_batch_tracked', e.target.checked)}
                  />
                </Form.Group>

                <Form.Group>
                  <Form.Check
                    type="checkbox"
                    id="create-is-serial-tracked"
                    label="Is Serial Tracked"
                    checked={formData.is_serial_tracked}
                    onChange={(e) => handleChange('is_serial_tracked', e.target.checked)}
                  />
                </Form.Group>
              </div>
            </Col>



            {/* Stock Control */}
            <Col md={12} className="mt-4">
              <h6 className="text-primary border-bottom">Stock Control & Tax</h6>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Min Stock Level</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.min_stock_level}
                  onChange={(e) => handleChange('min_stock_level', e.target.value)}
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Reorder Quantity</Form.Label>
                <Form.Control type="number" step="0.001" value={formData.reorder_qty} onChange={(e) => handleChange('reorder_qty', e.target.value)} />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <UniversalSearchableDropdown
                label="Default Tax Code"
                {...taxCodeDropdown}
                options={taxCodeOptions}
                value={formData.default_tax_code}
                onChange={(e) => handleChange('default_tax_code', e.target.value)}
                placeholder="Select tax code..."
                showIcon={false}
              />
            </Col>

            {/* Catalogue Details */}
            <Col md={12} className="mt-4">
              <h6 className="text-primary border-bottom">Rich Catalogue (Optional)</h6>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Brand</Form.Label>
                <Form.Control type="text" value={formData.brand} onChange={(e) => handleChange('brand', e.target.value)} placeholder="e.g. Samsung" />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Manufacturer</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.manufacturer}
                  onChange={(e) => handleChange('manufacturer', e.target.value)}
                  placeholder="e.g. Samsung Electronics"
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Barcode</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => handleChange('barcode', e.target.value)}
                  placeholder="e.g. 880608..."
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Weight</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.weight}
                  onChange={(e) => handleChange('weight', e.target.value)}
                  placeholder="e.g. 1.500"
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <UniversalSearchableDropdown
                label="Weight UOM"
                {...uomDropdown}
                options={uomOptions}
                value={formData.weight_uom}
                onChange={(e) => handleChange('weight_uom', e.target.value)}
                placeholder="Select weight UOM..."
                showIcon={false}
              />
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Length</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.length}
                  onChange={(e) => handleChange('length', e.target.value)}
                  placeholder="e.g. 10.000"
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Width</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.width}
                  onChange={(e) => handleChange('width', e.target.value)}
                  placeholder="e.g. 5.000"
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>Height</Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={formData.height}
                  onChange={(e) => handleChange('height', e.target.value)}
                  placeholder="e.g. 3.000"
                />
              </Form.Group>
            </Col>

            <Col lg={4}>
              <Form.Group>
                <Form.Label>HS Code</Form.Label>
                <Form.Control
                  type="text"
                  value={formData.hs_code}
                  onChange={(e) => handleChange('hs_code', e.target.value)}
                  placeholder="e.g. 84714900"
                />
              </Form.Group>
            </Col>

            <Col lg={12}>
              <Form.Group>
                <Form.Label>Image URL</Form.Label>
                <Form.Control
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => handleChange('image_url', e.target.value)}
                  placeholder="e.g. https://example.com/image.jpg"
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Enter item description..."
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Specification</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={formData.specification}
                  onChange={(e) => handleChange('specification', e.target.value)}
                  placeholder="Enter item specifications..."
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel="Create Item"
            primaryLoading={submitting}
            primaryDisabled={
              submitting ||
              !formData.name ||
              !formData.sub_category ||
              !formData.base_uom ||
              !formData.purchase_uom ||
              !formData.sale_uom ||
              !hasTypeFlag
            }
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateItemModal
