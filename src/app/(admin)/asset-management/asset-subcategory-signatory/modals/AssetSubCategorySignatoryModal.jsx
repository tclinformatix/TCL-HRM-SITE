'use client'

import { useEffect, useMemo, useState } from 'react'
import { Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { toggleEmployeeId } from '@/utils/employeeToggle'
import { showToast } from '@/utils/toast'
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
  submitting,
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

  useEffect(() => {
    if (!show) {
      setFormData(INITIAL_FORM)
      setEmployees([])
      setEmployeesLoading(false)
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
        showToast(err.message || 'Failed to load employees.', 'danger')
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

  const formattedEmployees = useMemo(() => {
    return employees
      .filter((emp) => !excludedEmployeeIds.has(String(emp.employee_id)))
      .map((emp) => ({
        id: String(emp.employee_id),
        name: emp.employee_full_name,
        subtitle: emp.employee_designation?.title || '',
      }))
  }, [employees, excludedEmployeeIds])

  const toggleEmployee = (employeeId) => {
    setFormData((prev) => ({
      ...prev,
      signatory_employee_ids: toggleEmployeeId(employeeId, prev.signatory_employee_ids),
    }))
  }

  const handleSelectAll = (ids, select) => {
    if (select) {
      const newSelection = Array.from(new Set([...formData.signatory_employee_ids, ...ids]))
      setFormData((prev) => ({
 ...prev,
signatory_employee_ids: newSelection 
}))
    } else {
      const newSelection = formData.signatory_employee_ids.filter((id) => !ids.includes(id))
      setFormData((prev) => ({
 ...prev,
signatory_employee_ids: newSelection 
}))
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!companyId || !categoryId || !subCategoryId) {
      showToast('Please select company, category, and sub category first.', 'danger')
      return
    }

    const levelNumber = Number(formData.level_number)
    if (!levelNumber || levelNumber < 1) {
      showToast('Level number is required.', 'danger')
      return
    }

    if (!formData.name.trim()) {
      showToast('Layer name is required.', 'danger')
      return
    }

    if (!formData.signatory_employee_ids.length) {
      showToast('Please select at least one employee.', 'danger')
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
                  onChange={(e) => setFormData((prev) => ({
 ...prev,
level_number: e.target.value 
}))}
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
                  onChange={(e) => setFormData((prev) => ({
 ...prev,
name: e.target.value 
}))}
                  placeholder="e.g. First Layer"
                  disabled={submitting}
                />
              </Form.Group>
            </Col>

            <Col md={12}>
              <Form.Group>
                {employeesLoading ? (
                  <div className="d-flex align-items-center text-muted p-3 bg-light rounded border">
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading employees...
                  </div>
                ) : (
                  <SearchableCheckboxList
                    label="Signatory Employees"
                    required
                    items={formattedEmployees}
                    selectedIds={formData.signatory_employee_ids}
                    onToggle={toggleEmployee}
                    onSelectAll={handleSelectAll}
                    placeholder="Search employee by name, ID, or designation..."
                    disabled={submitting}
                    maxHeight="320px"
                  />
                )}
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
                <Spinner animation="border" size="sm" />
                Creating...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:diskette-broken" />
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
