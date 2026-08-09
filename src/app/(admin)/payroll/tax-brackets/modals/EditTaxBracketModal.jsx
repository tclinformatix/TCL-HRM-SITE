'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const EditTaxBracketModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  genderOptions = [],
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    company: '',
    gender: '',
    bracket_name: '',
    min_amount: '',
    max_amount: '',
    tax_rate: '',
    effective_from: '',
    effective_to: '',
    is_active: true,
  })

  useEffect(() => {
    if (show && record) {
      setFormData({
        company: record.company || '',
        gender: record.gender || '',
        bracket_name: record.bracket_name || '',
        min_amount: record.min_amount || '0.00',
        max_amount: record.max_amount !== null && record.max_amount !== undefined ? record.max_amount : '',
        tax_rate: record.tax_rate || '',
        effective_from: record.effective_from || '',
        effective_to: record.effective_to || '',
        is_active: record.is_active ?? true,
      })
    }
  }, [show, record])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()

    // Validations
    if (!formData.bracket_name.trim()) {
      showToast('Bracket Name is required.', 'danger')
      return
    }
    if (formData.min_amount === '' || isNaN(Number(formData.min_amount))) {
      showToast('Valid Min Amount is required.', 'danger')
      return
    }
    if (formData.tax_rate === '' || isNaN(Number(formData.tax_rate))) {
      showToast('Valid Tax Rate is required.', 'danger')
      return
    }
    if (formData.max_amount !== '' && !isNaN(Number(formData.max_amount))) {
      if (Number(formData.min_amount) > Number(formData.max_amount)) {
        showToast('Min Amount cannot be greater than Max Amount.', 'danger')
        return
      }
    }
    if (formData.effective_from && formData.effective_to && formData.effective_from > formData.effective_to) {
      showToast('Effective From date must be on or before Effective To date.', 'danger')
      return
    }

    const payload = {
      company: Number(formData.company || record?.company),
      gender: formData.gender || record?.gender,
      bracket_name: formData.bracket_name.trim(),
      min_amount: String(Number(formData.min_amount).toFixed(2)),
      max_amount: formData.max_amount !== '' ? String(Number(formData.max_amount).toFixed(2)) : null,
      tax_rate: String(Number(formData.tax_rate).toFixed(2)),
      effective_from: formData.effective_from || null,
      effective_to: formData.effective_to || null,
      is_active: formData.is_active,
    }

    onSubmit(record.id, payload)
  }

  const isFormValid =
    formData.bracket_name.trim() &&
    formData.min_amount !== '' &&
    formData.tax_rate !== '' &&
    formData.effective_from

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit Tax Bracket"
      size="md"
      onSubmit={handleSubmit}
      submitLabel="Save Changes"
      submitting={submitting}
      submitDisabled={!isFormValid || submitting}>
      <Row className="g-3">
        {companies.length > 0 && record?.company && (
          <Col md={12}>
            <CompanyFilter
              options={companies}
              value={record.company}
              onChange={() => {}}
              disabled
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
            />
          </Col>
        )}

        {record?.gender && (
          <Col md={6}>
            <Form.Group>
              <Form.Label>Gender</Form.Label>
              <UniversalSearchableDropdown
                options={genderOptions}
                value={record.gender}
                onChange={() => {}}
                placeholder="Select Gender"
                showIcon={false}
                disabled
                isClearable={false}
                name="gender"
              />
            </Form.Group>
          </Col>
        )}

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Bracket Name <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="text"
              value={formData.bracket_name}
              onChange={(e) => handleChange('bracket_name', e.target.value)}
              placeholder="e.g. Next 100000"
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Min Amount <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              min="0"
              value={formData.min_amount}
              onChange={(e) => handleChange('min_amount', e.target.value)}
              placeholder="0.00"
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Max Amount <span className="text-muted">(Leave empty for unlimited)</span>
            </Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              min="0"
              value={formData.max_amount}
              onChange={(e) => handleChange('max_amount', e.target.value)}
              placeholder="e.g. 100000.00"
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Tax Rate (%) <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={formData.tax_rate}
              onChange={(e) => handleChange('tax_rate', e.target.value)}
              placeholder="e.g. 12.50"
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>
              Effective From <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.effective_from}
              onChange={(e) => handleChange('effective_from', e.target.value)}
              required
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <Form.Group>
            <Form.Label>Effective To</Form.Label>
            <UniversalDatePicker
              type="date"
              value={formData.effective_to}
              onChange={(e) => handleChange('effective_to', e.target.value)}
            />
          </Form.Group>
        </Col>

        <Col md={6} className="d-flex align-items-end pb-2">
          <Form.Group className="mb-0">
            <Form.Check
              type="checkbox"
              id="is_active_edit"
              label="Is Active"
              checked={formData.is_active}
              onChange={(e) => handleChange('is_active', e.target.checked)}
            />
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default EditTaxBracketModal
