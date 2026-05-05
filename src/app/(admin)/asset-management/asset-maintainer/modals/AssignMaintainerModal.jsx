'use client'

import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Form, Modal, Row, Col } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const EMPTY_FORM = {
  company: '',
  category: '',
  sub_category: '',
  employee_id: '',
}

const AssignMaintainerModal = ({
  show = false,
  onHide,
  title = 'Assign Maintainer',
  company = '',
  companyName = '',
  initialCategory = '',
  initialSubCategory = '',
  categoryOptions = [],
  subCategoryOptions = [],
  employeeOptions = [],
  loading = false,
  error = '',
  onCategoryChange,
  onSubCategoryChange,
  onAssign,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    if (show) {
      setFormData({
        ...EMPTY_FORM,
        company: String(company || ''),
        category: String(initialCategory || ''),
        sub_category: String(initialSubCategory || ''),
      })
      setValidationError('')
    }
  }, [show, company, initialCategory, initialSubCategory])

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setValidationError('')
  }, [])

  const handleCategoryChange = useCallback(
    (e) => {
      const value = e.target.value
      setFormData((prev) => ({
        ...prev,
        category: value,
        sub_category: '',
      }))
      if (onCategoryChange) {
        onCategoryChange(formData.company, value)
      }
    },
    [formData.company, onCategoryChange],
  )

  const handleClose = useCallback(() => {
    setFormData(EMPTY_FORM)
    setValidationError('')
    onHide()
  }, [onHide])

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault()
      if (!formData.company) return setValidationError('Company is required.')
      if (!formData.category) return setValidationError('Category is required.')
      if (!formData.sub_category) return setValidationError('Sub Category is required.')
      if (!formData.employee_id) return setValidationError('Employee is required.')

      try {
        await onAssign({
          employee_id: String(formData.employee_id).trim(),
          sub_category: Number(formData.sub_category),
        })
        handleClose()
      } catch (err) {
        console.error('Error assigning maintainer:', err)
      }
    },
    [formData, onAssign, handleClose],
  )

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
          {title}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          {validationError && <Alert variant="warning">{validationError}</Alert>}

          <Row className="g-3">
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-medium">
                  Company <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control type="text" value={companyName} readOnly disabled={loading} />
              </Form.Group>
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Category"
                required
                options={categoryOptions}
                value={formData.category}
                onChange={handleCategoryChange}
                placeholder="Select category..."
                isDisabled={loading || !formData.company}
                isClearable
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Sub Category"
                required
                options={subCategoryOptions}
                value={formData.sub_category}
                onChange={(e) => handleChange('sub_category', e.target.value)}
                placeholder="Select sub category..."
                isDisabled={loading || !formData.company || !formData.category}
                isClearable
                showIcon={false}
              />
            </Col>

            <Col md={12}>
              <UniversalSearchableDropdown
                label="Employee"
                required
                options={employeeOptions}
                value={formData.employee_id}
                onChange={(e) => handleChange('employee_id', e.target.value)}
                placeholder="Search and select employee..."
                isDisabled={loading}
                isClearable
                showIcon={false}
              />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? 'Assigning...' : 'Assign Maintainer'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssignMaintainerModal
