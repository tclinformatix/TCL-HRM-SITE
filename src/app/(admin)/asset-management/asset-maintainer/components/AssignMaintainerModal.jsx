'use client'

import { useCallback, useRef, useState } from 'react'
import { Alert, Button, Form, Modal } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { showToast } from '@/utils/toast'

const AssignMaintainerModal = ({
  show = false,
  onHide,
  title = 'Assign Maintainer',
  company = '',
  companyOptions = [],
  categoryOptions = [],
  subCategoryOptions = [],
  employeeOptions = [],
  loading = false,
  error = '',
  onCompanyChange,
  onCategoryChange,
  onSubCategoryChange,
  onAssign,
}) => {
  const formRef = useRef({
    company: company || '',
    category: '',
    sub_category: '',
    employee_id: '',
  })
  const [validationError, setValidationError] = useState('')
  const [localCategory, setLocalCategory] = useState('')
  const [localSubCategory, setLocalSubCategory] = useState('')

  const handleCompanyChange = useCallback(
    (value) => {
      formRef.current.company = value
      setValidationError('')
      setLocalCategory('')
      setLocalSubCategory('')
      formRef.current.category = ''
      formRef.current.sub_category = ''
      if (onCompanyChange) {
        onCompanyChange(value)
      }
    },
    [onCompanyChange],
  )

  const handleCategoryChange = useCallback(
    (value) => {
      formRef.current.category = value
      setLocalCategory(value)
      setLocalSubCategory('')
      formRef.current.sub_category = ''
      setValidationError('')
      if (onCategoryChange) {
        onCategoryChange(formRef.current.company, value)
      }
    },
    [onCategoryChange],
  )

  const handleSubCategoryChange = useCallback(
    (value) => {
      formRef.current.sub_category = value
      setLocalSubCategory(value)
      setValidationError('')
      if (onSubCategoryChange) {
        onSubCategoryChange(value)
      }
    },
    [onSubCategoryChange],
  )

  const handleEmployeeChange = useCallback((value) => {
    formRef.current.employee_id = value
    setValidationError('')
  }, [])

  const handleAssign = useCallback(async () => {
    if (!String(formRef.current.company || '').trim()) {
      setValidationError('Company is required.')
      return
    }
    if (!String(formRef.current.category || '').trim()) {
      setValidationError('Category is required.')
      return
    }
    if (!String(formRef.current.sub_category || '').trim()) {
      setValidationError('Sub Category is required.')
      return
    }
    if (!String(formRef.current.employee_id || '').trim()) {
      setValidationError('Employee is required.')
      return
    }

    try {
      await onAssign({
        employee_id: String(formRef.current.employee_id).trim(),
        sub_category: Number(formRef.current.sub_category),
      })
      formRef.current = { company: '', category: '', sub_category: '', employee_id: '' }
      setLocalCategory('')
      setLocalSubCategory('')
      setValidationError('')
    } catch (err) {
      console.error('Error assigning maintainer:', err)
    }
  }, [onAssign])

  const handleClose = useCallback(() => {
    formRef.current = { company: '', category: '', sub_category: '', employee_id: '' }
    setLocalCategory('')
    setLocalSubCategory('')
    setValidationError('')
    onHide()
  }, [onHide])

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {validationError && <Alert variant="warning">{validationError}</Alert>}

        <Form>
          <Form.Group className="mb-3">
            <Form.Label className="fw-medium">
              Company <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={companyOptions}
              value={formRef.current.company}
              onChange={handleCompanyChange}
              placeholder="Select company..."
              isDisabled={loading}
              isClearable
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-medium">
              Category <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={categoryOptions}
              value={localCategory}
              onChange={handleCategoryChange}
              placeholder="Select category..."
              isDisabled={loading || !formRef.current.company}
              isClearable
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-medium">
              Sub Category <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={subCategoryOptions}
              value={localSubCategory}
              onChange={handleSubCategoryChange}
              placeholder="Select sub category..."
              isDisabled={loading || !formRef.current.company || !localCategory}
              isClearable
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-medium">
              Employee <span className="text-danger">*</span>
            </Form.Label>
            <UniversalSearchableDropdown
              options={employeeOptions}
              value={formRef.current.employee_id}
              onChange={handleEmployeeChange}
              placeholder="Search and select employee..."
              isDisabled={loading}
              isClearable
            />
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleAssign} disabled={loading}>
          {loading ? 'Assigning...' : 'Assign Maintainer'}
        </Button>
      </Modal.Footer>
    </Modal>
  )
}

export default AssignMaintainerModal
