'use client'

import React, { useState, useEffect } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const EditManualTaxModal = ({
  show,
  onHide,
  onSubmit,
  record = null,
  companies = [],
  submitting = false,
}) => {
  const [formData, setFormData] = useState({
    amount: '',
  })

  useEffect(() => {
    if (show && record) {
      setFormData({
        amount: record.amount || '',
      })
    }
  }, [show, record])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()

    if (formData.amount === '' || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      showToast('Valid positive Amount is required.', 'danger')
      return
    }

    const payload = {
      amount: Number(formData.amount),
    }

    onSubmit(record.id, payload)
  }

  const isFormValid = formData.amount !== ''

  const employeeNameOption = record ? [{
    value: record.employee,
    label: `${record.employee} - ${record.employee_name || ''}`
  }] : []

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Edit Manual Tax"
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

        {record?.employee && (
          <Col md={12}>
            <Form.Group>
              <Form.Label>Employee</Form.Label>
              <UniversalSearchableDropdown
                options={employeeNameOption}
                value={record.employee}
                onChange={() => {}}
                placeholder="Select Employee"
                showIcon={false}
                disabled
                isClearable={false}
                name="employee"
              />
            </Form.Group>
          </Col>
        )}

        <Col md={12}>
          <Form.Group>
            <Form.Label>
              Tax Amount <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              min="0"
              value={formData.amount}
              onChange={(e) => handleChange('amount', e.target.value)}
              placeholder="0.00"
              required
            />
          </Form.Group>
        </Col>
      </Row>
    </AppModal>
  )
}

export default EditManualTaxModal
