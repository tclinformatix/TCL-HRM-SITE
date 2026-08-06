'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { employeeSpecificHolidayApi } from '../utils/employeeSpecificHolidayApi'

const getEmployeeName = (emp) => {
  if (!emp) return ''
  return [
    emp.employee_first_name,
    emp.employee_middle_name,
    emp.employee_last_name
  ].filter(Boolean).join(' ')
}

const BulkUpdateEmployeeSpecificHolidayModal = ({
  show,
  onHide,
  onSubmit,
  companies = [],
  dayChoices = [],
  companyId = '',
  submitting = false,
}) => {
  const [selectedEmployees, setSelectedEmployees] = useState([])
  const [selectedDays, setSelectedDays] = useState([])
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('')
  const [bulkCompanyFilter, setBulkCompanyFilter] = useState('')
  const [bulkDepartmentFilter, setBulkDepartmentFilter] = useState('')
  const [bulkDesignationFilter, setBulkDesignationFilter] = useState('')
  const [bulkLocationFilter, setBulkLocationFilter] = useState('')

  // 1. Cascading Dropdown Schema for Modal
  const dropdownFields = useMemo(() => ({
    location_id: {
      dependsOn: 'company',
      apiKey: 'location',
      queryParamKey: 'location_id',
      responseKey: 'locations',
      label: 'Location',
      valueKey: 'id',
      labelKey: 'name',
    },
    department_id: {
      dependsOn: 'location_id',
      apiKey: 'department',
      queryParamKey: 'department_id',
      responseKey: 'departments',
      label: 'Department',
      valueKey: 'id',
      labelKey: 'name',
    },
    designation_id: {
      dependsOn: 'department_id',
      apiKey: 'designation',
      queryParamKey: 'designation_id',
      responseKey: 'designations',
      label: 'Designation',
      valueKey: 'id',
      labelKey: 'title',
    },
  }), [])

  // 2. Local cascading dropdowns state management
  const {
    fields,
    handleFilterChange,
  } = useDependencyDropdowns(
    employeeSpecificHolidayApi.getUtils,
    {
      company: { value: bulkCompanyFilter, queryParamKey: 'company_id' },
      location_id: dropdownFields.location_id,
      department_id: dropdownFields.department_id,
      designation_id: dropdownFields.designation_id,
    },
    { syncUrl: false }
  )

  // Reset modal state on open
  useEffect(() => {
    if (show) {
      setSelectedEmployees([])
      setSelectedDays([])
      setEmployeeSearchTerm('')
      setBulkCompanyFilter(companyId || '')
      setBulkDepartmentFilter('')
      setBulkDesignationFilter('')
      setBulkLocationFilter('')
    }
  }, [show, companyId])

  // Clear selections when filters change
  useEffect(() => {
    if (bulkCompanyFilter) {
      setBulkDepartmentFilter('')
      setBulkDesignationFilter('')
      setBulkLocationFilter('')
    }
  }, [bulkCompanyFilter])

  // Fetch employees list dynamically based on all selected filter states
  const [employees, setEmployees] = useState([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)

  const fetchEmployees = async () => {
    if (!bulkCompanyFilter) {
      setEmployees([])
      return
    }
    setLoadingEmployees(true)
    try {
      const res = await employeeSpecificHolidayApi.getUtils({
        company_id: bulkCompanyFilter,
        location_id: bulkLocationFilter,
        department_id: bulkDepartmentFilter,
        designation_id: bulkDesignationFilter,
        employee: 'true',
        search: employeeSearchTerm,
      })
      setEmployees(res.employees?.results || [])
    } catch (e) {
      console.error('Failed to fetch employees list for bulk:', e)
    } finally {
      setLoadingEmployees(false)
    }
  }

  useEffect(() => {
    const handler = setTimeout(() => {
      fetchEmployees()
    }, 350)
    return () => clearTimeout(handler)
  }, [bulkCompanyFilter, bulkLocationFilter, bulkDepartmentFilter, bulkDesignationFilter, employeeSearchTerm])

  const handleEmployeeToggle = (employeeId) => {
    setSelectedEmployees(prev => {
      if (prev.includes(employeeId)) {
        return prev.filter(id => id !== employeeId)
      } else {
        return [...prev, employeeId]
      }
    })
  }

  const handleBulkDayToggle = (day) => {
    setSelectedDays(prev =>
      prev.includes(day)
        ? prev.filter(d => d !== day)
        : [...prev, day]
    )
  }

  const handleSubmit = (e) => {
    if (e?.preventDefault) e.preventDefault()
    if (selectedEmployees.length === 0 || selectedDays.length === 0) return
    const employeesData = selectedEmployees.map(empId => ({
      employee: empId,
      holiday_days: selectedDays
    }))
    onSubmit({ employees: employeesData })
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Bulk Update Employee Specific Holidays"
      size="xl"
      onSubmit={handleSubmit}
      submitLabel="Apply Bulk Update"
      submitting={submitting}
      submitDisabled={selectedEmployees.length === 0 || selectedDays.length === 0}
    >
      <Row className="g-3">
        <Col lg={4} className="border-end">
          <h5 className="mb-3 fs-14 fw-semibold text-primary">1. Filter Employees</h5>
          <Form.Group className="mb-3">
            <Form.Label className="fs-12 text-muted fw-semibold">Company</Form.Label>
            <UniversalSearchableDropdown
              options={companies}
              value={bulkCompanyFilter}
              onChange={(e) => setBulkCompanyFilter(e.target.value)}
              placeholder="All Companies"
              valueKey="id"
              labelKey={(c) => c.name || c.company_name}
              icon="solar:buildings-broken"
            />
          </Form.Group>

          {fields.map((field) => (
            <Form.Group className="mb-3" key={field.queryParamKey}>
              <Form.Label className="fs-12 text-muted fw-semibold">{field.label}</Form.Label>
              <UniversalSearchableDropdown
                options={field.options}
                value={field.value}
                onChange={(e) => {
                  handleFilterChange(field.queryParamKey, e.target.value)
                  if (field.queryParamKey === 'location_id') setBulkLocationFilter(e.target.value)
                  if (field.queryParamKey === 'department_id') setBulkDepartmentFilter(e.target.value)
                  if (field.queryParamKey === 'designation_id') setBulkDesignationFilter(e.target.value)
                }}
                placeholder={field.placeholder}
                disabled={field.disabled}
                valueKey="value"
                labelKey="label"
                icon={
                  field.queryParamKey === 'location_id'
                    ? 'solar:map-point-broken'
                    : field.queryParamKey === 'department_id'
                    ? 'solar:structure-broken'
                    : 'solar:shield-user-broken'
                }
              />
            </Form.Group>
          ))}
        </Col>

        <Col lg={4} className="border-end">
          <h5 className="mb-3 fs-14 fw-semibold text-primary">2. Select Employees ({selectedEmployees.length})</h5>
          <Form.Group className="mb-3">
            <Form.Control
              type="text"
              placeholder="Search employees in list..."
              value={employeeSearchTerm}
              onChange={(e) => setEmployeeSearchTerm(e.target.value)}
            />
          </Form.Group>

          <div className="border rounded p-2 bg-light-subtle" style={{ height: '300px', overflowY: 'auto' }}>
            {loadingEmployees ? (
              <div className="text-muted text-center py-5">Loading employees...</div>
            ) : employees.length === 0 ? (
              <div className="text-muted text-center py-5">No matching employees</div>
            ) : (
              employees.map(emp => (
                <Form.Check
                  key={emp.employee_id}
                  type="checkbox"
                  id={`bulk-emp-${emp.employee_id}`}
                  checked={selectedEmployees.includes(emp.employee_id)}
                  onChange={() => handleEmployeeToggle(emp.employee_id)}
                  label={
                    <div>
                      <span className="fw-medium text-dark">{getEmployeeName(emp)}</span>{' '}
                      <small className="text-muted">({emp.employee_id})</small>
                      {(emp.employee_department__name || emp.employee_designation__title) && (
                        <div className="text-muted fs-11" style={{ marginTop: '-2px' }}>
                          {[emp.employee_department__name, emp.employee_designation__title].filter(Boolean).join(' | ')}
                        </div>
                      )}
                    </div>
                  }
                  className="mb-2 fs-13"
                />
              ))
            )}
          </div>

          <div className="mt-2 d-flex justify-content-between">
            <AppButton
              variant="soft-secondary"
              size="sm"
              onClick={() => setSelectedEmployees(employees.map(e => e.employee_id))}
              disabled={employees.length === 0}
            >
              Select All
            </AppButton>
            <AppButton
              variant="soft-secondary"
              size="sm"
              onClick={() => setSelectedEmployees([])}
            >
              Clear Selection
            </AppButton>
          </div>
        </Col>

        <Col lg={4}>
          <h5 className="mb-3 fs-14 fw-semibold text-primary">3. Define Holiday Days</h5>
          <Row className="g-2">
            {dayChoices.map(day => (
              <Col key={day.value} xs={12}>
                <Form.Check
                  type="checkbox"
                  id={`bulk-day-${day.value}`}
                  checked={selectedDays.includes(day.value)}
                  onChange={() => handleBulkDayToggle(day.value)}
                  label={day.label}
                  className="fs-13"
                />
              </Col>
            ))}
          </Row>
        </Col>
      </Row>
    </AppModal>
  )
}

export default BulkUpdateEmployeeSpecificHolidayModal
