'use client'

import { useEffect, useMemo, useState } from 'react'
import { Alert, Col, Form, Modal, Row, Spinner, InputGroup } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EmployeeCheckbox from '@/components/EmployeeCheckbox'
import { toggleEmployeeId } from '@/utils/employeeToggle'
import useTimedState from '@/hooks/useTimedState'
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
  const [localError, setLocalError] = useTimedState('')
  const [employeeSearch, setEmployeeSearch] = useState('')

  useEffect(() => {
    if (!show) {
      setFormData(INITIAL_FORM)
      setEmployees([])
      setEmployeesLoading(false)
      setLocalError('')
      setEmployeeSearch('')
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
        if (excludedEmployeeIds.has(empId)) return false

        if (employeeSearch) {
          const q = employeeSearch.toLowerCase()
          const name = String(employee.employee_full_name || '').toLowerCase()
          const id = String(employee.employee_id || '').toLowerCase()
          const designation = String(employee.employee_designation?.title || '').toLowerCase()
          return name.includes(q) || id.includes(q) || designation.includes(q)
        }

        return true
      }),
    [employees, excludedEmployeeIds, employeeSearch],
  )

  const toggleEmployee = (employeeId) => {
    setFormData((prev) => ({
      ...prev,
      signatory_employee_ids: toggleEmployeeId(employeeId, prev.signatory_employee_ids),
    }))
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
                  <>
                    <InputGroup size="sm" className="mb-2">
                      <InputGroup.Text className="bg-light border-end-0">
                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                      </InputGroup.Text>
                      <Form.Control
                        className="border-start-0 bg-light"
                        placeholder="Search employee by name, ID, or designation..."
                        value={employeeSearch}
                        onChange={(e) => setEmployeeSearch(e.target.value)}
                      />
                      {employeeSearch && (
                        <AppButton variant="outline-secondary" onClick={() => setEmployeeSearch('')}>
                          <IconifyIcon icon="solar:close-circle-broken" />
                        </AppButton>
                      )}
                    </InputGroup>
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
                  </>
                )}
                <Form.Text className="text-muted">
                  Selected: {formData.signatory_employee_ids.length} employee{formData.signatory_employee_ids.length !== 1 ? 's' : ''}
                </Form.Text>
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer>
          <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton type="submit" variant="primary" disabled={submitting || employeesLoading || !companyId || !categoryId || !subCategoryId}>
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
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default AssetSubCategorySignatoryModal
