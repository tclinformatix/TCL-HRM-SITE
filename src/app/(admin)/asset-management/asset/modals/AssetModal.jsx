'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const EMPTY_FORM = {
  name: '',
  category: '',
  sub_category: '',
  brand: '',
  engine_no: '',
  ip_address: '',
  registration_expiry: '',
  purchase_date: '',
  purchase_cost: '',
  warranty_end_date: '',
  useful_life_months: '',
  residual_value: '',
  depreciation_method: 'STRAIGHT_LINE',
  insurance_policy_no: '',
  insurance_expiry: '',
  insured_value: '',
}

const DEPRECIATION_METHODS = [
  { value: 'STRAIGHT_LINE', label: 'Straight Line' },
  { value: 'DIMINISHING', label: 'Diminishing / Reducing Balance' },
  { value: 'STRAIGHT_LINE_PERCENT', label: 'Straight Line (rate of cost)' },
]

const AssetModal = ({
  show,
  company,
  companyName = '',
  categoryOptions = [],
  subCategoryOptions = [],
  onHide,
  onSave,
  submitting,
  error,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)

  useEffect(() => {
    if (!show) return
    setFormData(EMPTY_FORM)
  }, [show, company])

  const categoryValue = String(formData.category || '')
  const filteredSubCategoryOptions = useMemo(
    () => subCategoryOptions.filter((item) => !categoryValue || String(item.category) === categoryValue),
    [subCategoryOptions, categoryValue],
  )

  useEffect(() => {
    if (!formData.sub_category) return
    const stillVisible = filteredSubCategoryOptions.some((item) => String(item.id) === String(formData.sub_category))
    if (!stillVisible) {
      setFormData((prev) => ({ ...prev, sub_category: '' }))
    }
  }, [filteredSubCategoryOptions, formData.sub_category])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    onSave({
      company,
      name: formData.name.trim(),
      category: Number(formData.category),
      sub_category: Number(formData.sub_category),
      brand: formData.brand.trim(),
      engine_no: formData.engine_no.trim(),
      ip_address: formData.ip_address.trim(),
      registration_expiry: formData.registration_expiry || undefined,
      purchase_date: formData.purchase_date || undefined,
      purchase_cost: formData.purchase_cost || undefined,
      warranty_end_date: formData.warranty_end_date || undefined,
      useful_life_months: formData.useful_life_months === '' ? undefined : Number(formData.useful_life_months),
      residual_value: formData.residual_value || undefined,
      depreciation_method: formData.depreciation_method,
      insurance_policy_no: formData.insurance_policy_no.trim() || undefined,
      insurance_expiry: formData.insurance_expiry || undefined,
      insured_value: formData.insured_value || undefined,
    })
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
          Create Asset
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {error}
            </Alert>
          )}

          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label>Company</Form.Label>
                <Form.Control value={companyName || company} disabled />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="e.g. Komatsu PC200 Excavator"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Category"
                required
                options={categoryOptions.map((item) => ({ value: String(item.id), label: item.name }))}
                value={formData.category}
                onChange={(e) => handleChange('category', e.target.value)}
                placeholder="Select category..."
                showIcon={false}
                renderInPortal={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Sub Category"
                required
                options={filteredSubCategoryOptions.map((item) => ({ value: String(item.id), label: item.name }))}
                value={formData.sub_category}
                onChange={(e) => handleChange('sub_category', e.target.value)}
                placeholder="Select sub category..."
                showIcon={false}
                disabled={!formData.category}
                renderInPortal={false}
              />
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Brand <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={formData.brand}
                  onChange={(e) => handleChange('brand', e.target.value)}
                  placeholder="e.g. Komatsu"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Engine No <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={formData.engine_no}
                  onChange={(e) => handleChange('engine_no', e.target.value)}
                  placeholder="e.g. E123456789"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>IP Address <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  value={formData.ip_address}
                  onChange={(e) => handleChange('ip_address', e.target.value)}
                  placeholder="e.g. 192.168.1.1"
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Registration Expiry <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="date"
                  value={formData.registration_expiry}
                  onChange={(e) => handleChange('registration_expiry', e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Purchase Date</Form.Label>
                <Form.Control type="date" value={formData.purchase_date} onChange={(e) => handleChange('purchase_date', e.target.value)} />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Purchase Cost</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.purchase_cost}
                  onChange={(e) => handleChange('purchase_cost', e.target.value)}
                  placeholder="e.g. 250000.00"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Warranty End Date</Form.Label>
                <Form.Control
                  type="date"
                  value={formData.warranty_end_date}
                  onChange={(e) => handleChange('warranty_end_date', e.target.value)}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Useful Life (months)</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  value={formData.useful_life_months}
                  onChange={(e) => handleChange('useful_life_months', e.target.value)}
                  placeholder="e.g. 120"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Residual Value</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.residual_value}
                  onChange={(e) => handleChange('residual_value', e.target.value)}
                  placeholder="e.g. 25000.00"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Depreciation Method</Form.Label>
                <Form.Select value={formData.depreciation_method} onChange={(e) => handleChange('depreciation_method', e.target.value)}>
                  {DEPRECIATION_METHODS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Insurance Policy No</Form.Label>
                <Form.Control
                  value={formData.insurance_policy_no}
                  onChange={(e) => handleChange('insurance_policy_no', e.target.value)}
                  placeholder="e.g. POL-2023-HEQ"
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Insurance Expiry</Form.Label>
                <Form.Control type="date" value={formData.insurance_expiry} onChange={(e) => handleChange('insurance_expiry', e.target.value)} />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label>Insured Value</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.insured_value}
                  onChange={(e) => handleChange('insured_value', e.target.value)}
                  placeholder="e.g. 220000.00"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                Saving...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                Create
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetModal
