'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { itemApi } from '../utils/itemApi'

const CreateItemModal = ({
  show,
  onHide,
  onSubmit,
  company,
  categoryOptions = [],
  rawSubCategories = [],
  subCategoryOptions = [],
  uomOptions = [],
  valuationMethodOptions = [],
  warehouseOptions = [],
  taxCodeOptions = [],
  submitting = false,
  initialFilters = {},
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
  const [loadingSubCategories, setLoadingSubCategories] = useState(false)

  useEffect(() => {
    const fetchSubCategories = async () => {
      if (!company || !formData.category) {
        setSubCategoryList([])
        return
      }
      setLoadingSubCategories(true)
      try {
        const utils = await itemApi.getUtils(company, formData.category)
        setSubCategoryList(Array.isArray(utils?.sub_categories) ? utils.sub_categories : [])
      } catch (err) {
        console.error('Failed to load sub-categories:', err)
      } finally {
        setLoadingSubCategories(false)
      }
    }

    fetchSubCategories()
  }, [company, formData.category])

  useEffect(() => {
    if (!show) {
      setSubCategoryList([])
    }
  }, [show])

  const filteredSubCategories = React.useMemo(() => {
    return subCategoryList.map((item) => ({
      value: String(item.id),
      label: item.name,
    }))
  }, [subCategoryList])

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
        is_service: initialFilters?.is_service === 'true',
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
    <Modal show={show} onHide={onHide} centered size="xl" scrollable>
      <Modal.Header closeButton>
        <Modal.Title>Create Item</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body style={{ maxHeight: 'calc(100vh - 200px)' }}>
          <Row className="g-3">
            {/* Core Info */}
            <Col md={12}>
              <h6 className="text-primary border-bottom pb-1">Core Information</h6>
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

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Category"
                required
                options={categoryOptions}
                value={formData.category}
                onChange={(e) => {
                  const catId = e.target.value
                  handleChange('category', catId)
                  handleChange('sub_category', '')
                }}
                placeholder="Select category..."
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Sub Category"
                required
                options={filteredSubCategories}
                value={formData.sub_category}
                onChange={(e) => {
                  handleChange('sub_category', e.target.value)
                }}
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

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Purchase UOM"
                required
                options={uomOptions}
                value={formData.purchase_uom}
                onChange={(e) => handleChange('purchase_uom', e.target.value)}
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
                onChange={(e) => handleChange('sale_uom', e.target.value)}
                placeholder="Select sale UOM..."
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Valuation Method Override"
                options={valuationMethodOptions}
                value={formData.valuation_method_override}
                onChange={(e) => handleChange('valuation_method_override', e.target.value)}
                placeholder="System Default"
                showIcon={false}
              />
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Default Warehouse"
                options={warehouseOptions}
                value={formData.default_warehouse}
                onChange={(e) => handleChange('default_warehouse', e.target.value)}
                placeholder="Select warehouse..."
                showIcon={false}
              />
            </Col>

            {/* Type Flags */}
            <Col md={12} className="mt-4">
              <h6 className="text-primary border-bottom">
                Type Flags <span className="text-danger">*</span>
              </h6>
            </Col>

            <Col md={12} className="d-flex flex-wrap gap-4 py-1">
              <Form.Group>
                <Form.Check
                  type="checkbox"
                  id="create-is-stock-item"
                  label="Is Stock Item"
                  checked={formData.is_stock_item}
                  onChange={(e) => handleChange('is_stock_item', e.target.checked)}
                />
              </Form.Group>

              <Form.Group>
                <Form.Check
                  type="checkbox"
                  id="create-is-consumable"
                  label="Is Consumable"
                  checked={formData.is_consumable}
                  onChange={(e) => handleChange('is_consumable', e.target.checked)}
                />
              </Form.Group>

              <Form.Group>
                <Form.Check
                  type="checkbox"
                  id="create-is-service"
                  label="Is Service"
                  checked={formData.is_service}
                  onChange={(e) => handleChange('is_service', e.target.checked)}
                />
              </Form.Group>

              <Form.Group>
                <Form.Check
                  type="checkbox"
                  id="create-is-producible"
                  label="Is Producible"
                  checked={formData.is_producible}
                  onChange={(e) => handleChange('is_producible', e.target.checked)}
                />
              </Form.Group>

              <Form.Group>
                <Form.Check
                  type="checkbox"
                  id="create-is-tool"
                  label="Is Tool"
                  checked={formData.is_tool}
                  onChange={(e) => handleChange('is_tool', e.target.checked)}
                />
              </Form.Group>
            </Col>

            {/* Tracking */}
            <Col md={12} className="mt-4">
              <h6 className="text-primary border-bottom pb-1">Tracking</h6>
            </Col>

            <Col md={12} className="d-flex flex-wrap gap-4 py-1">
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
            </Col>

            {!(formData.is_stock_item || formData.is_consumable || formData.is_service || formData.is_producible || formData.is_tool) && (
              <Col md={12} className="mt-0">
                <small className="text-danger">
                  At least one Type Flag (Stock, Consumable, Service, Producible, or Tool) must be selected.
                </small>
              </Col>
            )}

            {/* Stock Control */}
            <Col md={12} className="mt-4">
              <h6 className="text-primary border-bottom pb-1">Stock Control & Tax</h6>
            </Col>

            <Col md={4}>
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

            <Col md={4}>
              <Form.Group>
                <Form.Label>Reorder Quantity</Form.Label>
                <Form.Control type="number" step="0.001" value={formData.reorder_qty} onChange={(e) => handleChange('reorder_qty', e.target.value)} />
              </Form.Group>
            </Col>

            <Col md={4}>
              <UniversalSearchableDropdown
                label="Default Tax Code"
                options={taxCodeOptions}
                value={formData.default_tax_code}
                onChange={(e) => handleChange('default_tax_code', e.target.value)}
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
                <Form.Label>Brand</Form.Label>
                <Form.Control type="text" value={formData.brand} onChange={(e) => handleChange('brand', e.target.value)} placeholder="e.g. Samsung" />
              </Form.Group>
            </Col>

            <Col md={4}>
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

            <Col md={4}>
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

            <Col md={3}>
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

            <Col md={3}>
              <UniversalSearchableDropdown
                label="Weight UOM"
                options={uomOptions}
                value={formData.weight_uom}
                onChange={(e) => handleChange('weight_uom', e.target.value)}
                placeholder="Select weight UOM..."
                showIcon={false}
              />
            </Col>

            <Col md={2}>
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

            <Col md={2}>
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

            <Col md={2}>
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

            <Col md={4}>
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

            <Col md={8}>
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

            <Col md={6}>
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

            <Col md={6}>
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
          <AppButton variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            type="submit"
            disabled={
              submitting ||
              !formData.name ||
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
            }>
            {submitting ? <Spinner animation="border" size="sm" className="me-1" /> : null}
            Create Item
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateItemModal
