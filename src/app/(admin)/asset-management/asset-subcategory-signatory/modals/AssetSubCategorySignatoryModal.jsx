'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeCheckbox from '@/components/EmployeeCheckbox'
import { assetSubCategorySignatoryApi } from '../utils/assetSubCategorySignatoryApi'

const INITIAL_FORM = {
  level_number: '',
  name: '',
  signatory_employee_ids: [],
}

const AssetSubCategorySignatoryModal = ({
  show,
  onHide,
  onSave,
  onDismissError,
  submitting,
  error,
  companyId,
  companyName,
  categoryId,
  categoryName,
  subCategoryId,
  subCategoryName,
  excludedEmployeeIds = new Set(),
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [employees, setEmployees] = useState([])
  const [employeesLoading, setEmployeesLoading] = useState(false)
  const [localError, setLocalError] = useState('')

  useEffect(() => {
    if (!show) {
      setFormData(INITIAL_FORM)
      setEmployees([])
      setEmployeesLoading(false)
      setLocalError('')
      return
    }

    setFormData((prev) => ({
      ...prev,
      level_number: prev.level_number || '',
      name: prev.name || '',
      signatory_employee_ids: prev.signatory_employee_ids || [],
    }))
  }, [show])

  useEffect(() => {
    if (!show || (!error && !localError)) return

    const timeoutId = setTimeout(() => {
      setLocalError('')
      if (typeof onDismissError === 'function') onDismissError()
    }, 5000)

    return () => clearTimeout(timeoutId)
  }, [show, error, localError, onDismissError])

  useEffect(() => {
    let active = true

    const loadChoices = async () => {
      if (!show || !companyId || !categoryId) {
        setEmployees([])
        setEmployeesLoading(false)
        return
      }

      setEmployeesLoading(true)
      try {
        const data = await assetSubCategorySignatoryApi.getUtils(companyId, categoryId)
        if (!active) return

        setEmployees(Array.isArray(data?.employees) ? data.employees : [])
      } catch (err) {
        if (!active) return
        setEmployees([])
        setLocalError(err.message || 'Failed to load employees.')
      } finally {
        if (active) {
          setEmployeesLoading(false)
        }
      }
    }

    loadChoices()

    return () => {
      active = false
    }
  }, [show, companyId, categoryId])

  const filteredEmployees = useMemo(
    () =>
      employees.filter((employee) => {
        const empId = String(employee.employee_id)
        return !excludedEmployeeIds.has(empId)
      }),
    [employees, excludedEmployeeIds],
  )

  const toggleEmployee = (employeeId) => {
    setFormData((prev) => {
      const empIdStr = String(employeeId)
      const currentIds = prev.signatory_employee_ids.map(String)
      const newIds = currentIds.includes(empIdStr) ? currentIds.filter((id) => id !== empIdStr) : [...currentIds, empIdStr]
      return { ...prev, signatory_employee_ids: newIds }
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setLocalError('')

    if (!companyId || !categoryId || !subCategoryId) {
      setLocalError('Please select company, category, and sub category first.')
      return
    }

    const levelNumber = Number(formData.level_number)
    if (!levelNumber || levelNumber < 1) {
      setLocalError('Level number is required.')
      return
    }

    if (!formData.name.trim()) {
      setLocalError('Layer name is required.')
      return
    }

    if (!formData.signatory_employee_ids.length) {
      setLocalError('Please select at least one employee.')
      return
    }

    onSave({
      sub_category: Number(subCategoryId),
      level_number: levelNumber,
      name: formData.name.trim(),
      signatory_employee_ids: formData.signatory_employee_ids,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static" size="lg">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
          Create Asset Sub Category Signatory Layer
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {(error || localError) && (
            <Alert
              variant="danger"
              dismissible
              onClose={() => {
                setLocalError('')
                if (typeof onDismissError === 'function') onDismissError()
              }}
              className="mb-3">
              <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
              {error || localError}
            </Alert>
          )}

          {employeesLoading && (
            <Alert variant="light" className="mb-3">
              <Spinner animation="border" size="sm" className="me-2" />
              Loading choices...
            </Alert>
          )}

          <Row className="g-3 mb-3">
            <Col md={4}>
              <Form.Group>
                <Form.Label>Company</Form.Label>
                <Form.Control value={companyName || '—'} disabled />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Category</Form.Label>
                <Form.Control value={categoryName || '—'} disabled />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Sub Category</Form.Label>
                <Form.Control value={subCategoryName || '—'} disabled />
              </Form.Group>
            </Col>
          </Row>

          <Row className="g-3">
            <Col md={4}>
              <Form.Group>
                <Form.Label>
                  Level Number <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  min="1"
                  value={formData.level_number}
                  onChange={(e) => setFormData((prev) => ({ ...prev, level_number: e.target.value }))}
                  placeholder="Example: 1"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={8}>
              <Form.Group>
                <Form.Label>
                  Layer Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. First Layer"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                <Form.Label>
                  Signatory Employees <span className="text-danger">*</span>
                </Form.Label>
                {employeesLoading ? (
                  <Alert variant="light" className="mb-0">
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading employees...
                  </Alert>
                ) : (
                  <div className="border rounded p-3" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    {filteredEmployees.length > 0 ? (
                      <>
                        {formData.signatory_employee_ids.length > 0 && (
                          <>
                            <div className="text-muted small px-1 mb-2 fw-semibold">
                              <IconifyIcon icon="solar:check-circle-broken" className="me-1 text-success" />
                              Selected ({formData.signatory_employee_ids.length})
                            </div>
                            {filteredEmployees
                              .filter((e) => formData.signatory_employee_ids.includes(String(e.employee_id)))
                              .map((emp) => (
                                <EmployeeCheckbox key={emp.employee_id} emp={emp} checked={true} onToggle={toggleEmployee} disabled={submitting} />
                              ))}
                            <hr className="my-2" />
                          </>
                        )}
                        <div className="text-muted small px-1 mb-2 fw-semibold">
                          {formData.signatory_employee_ids.length > 0 ? 'Others' : 'Available Employees'}
                        </div>
                        {filteredEmployees
                          .filter((e) => !formData.signatory_employee_ids.includes(String(e.employee_id)))
                          .map((emp) => (
                            <EmployeeCheckbox key={emp.employee_id} emp={emp} checked={false} onToggle={toggleEmployee} disabled={submitting} />
                          ))}
                      </>
                    ) : (
                      <div className="text-muted text-center py-4">No employees available</div>
                    )}
                  </div>
                )}
                <Form.Text className="text-muted">
                  Selected: {formData.signatory_employee_ids.length} employee{formData.signatory_employee_ids.length !== 1 ? 's' : ''}
                </Form.Text>
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting || employeesLoading || !companyId || !categoryId || !subCategoryId}>
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Creating...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                Create Layer
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetSubCategorySignatoryModal
