'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import CompanyFilter from '@/components/ui/CompanyFilter'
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
      dependsOn: 'company',
      optionalDependsOn: 'location_id',
      apiKey: 'department',
      queryParamKey: 'department_id',
      responseKey: 'departments',
      label: 'Department',
      valueKey: 'id',
      labelKey: 'name',
    },
    designation_id: {
      dependsOn: 'company',
      optionalDependsOn: ['location_id', 'department_id'],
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
      location_id: { ...dropdownFields.location_id, value: bulkLocationFilter },
      department_id: { ...dropdownFields.department_id, value: bulkDepartmentFilter },
      designation_id: { ...dropdownFields.designation_id, value: bulkDesignationFilter },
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
      setBulkLocationFilter('')
      setBulkDepartmentFilter('')
      setBulkDesignationFilter('')
    }
  }, [show, companyId])

  // Clear selections when filters change
  useEffect(() => {
    setBulkLocationFilter('')
    setBulkDepartmentFilter('')
    setBulkDesignationFilter('')
  }, [bulkCompanyFilter])

  useEffect(() => {
    setBulkDepartmentFilter('')
    setBulkDesignationFilter('')
  }, [bulkLocationFilter])

  useEffect(() => {
    setBulkDesignationFilter('')
  }, [bulkDepartmentFilter])

  // Fetch employees list dynamically based on all selected filter states
  const [employees, setEmployees] = useState([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [employeesPage, setEmployeesPage] = useState(1)
  const [hasMoreEmployees, setHasMoreEmployees] = useState(false)
  const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false)

  const fetchEmployees = async () => {
    if (!bulkCompanyFilter) {
      setEmployees([])
      setHasMoreEmployees(false)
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
        employee_search: employeeSearchTerm,
        employees_page: 1,
      })
      setEmployees(res.employees?.results || [])
      setEmployeesPage(1)
      setHasMoreEmployees(Boolean(res.employees?.next))
    } catch (e) {
      console.error('Failed to fetch employees list for bulk:', e)
    } finally {
      setLoadingEmployees(false)
    }
  }

  const loadMoreEmployees = async () => {
    if (loadingMoreEmployees || !hasMoreEmployees) return
    setLoadingMoreEmployees(true)
    const nextPage = employeesPage + 1
    try {
      const res = await employeeSpecificHolidayApi.getUtils({
        company_id: bulkCompanyFilter,
        location_id: bulkLocationFilter,
        department_id: bulkDepartmentFilter,
        designation_id: bulkDesignationFilter,
        employee: 'true',
        employee_search: employeeSearchTerm,
        employees_page: nextPage,
      })
      const newResults = res.employees?.results || []
      setEmployees(prev => [...prev, ...newResults])
      setEmployeesPage(nextPage)
      setHasMoreEmployees(Boolean(res.employees?.next))
    } catch (e) {
      console.error('Failed to load more employees for bulk:', e)
    } finally {
      setLoadingMoreEmployees(false)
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
      const idStr = String(employeeId)
      if (prev.includes(idStr)) {
        return prev.filter(id => id !== idStr)
      } else {
        return [...prev, idStr]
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

  // Format dynamic employees list for SearchableCheckboxList component
  const checkboxListItems = useMemo(() => {
    return employees.map((emp) => {
      const name = getEmployeeName(emp)
      const dept = emp.employee_department__name || ''
      const desig = emp.employee_designation__title || ''
      return {
        id: String(emp.employee_id),
        name: name,
        subtitle: [dept, desig].filter(Boolean).join(' | '),
      }
    })
  }, [employees])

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
        {/* Step 1: Filter Employees */}
        <Col lg={3}>
          <div className="d-flex flex-column h-100 bg-light-subtle rounded-3 p-3 border border-light-subtle shadow-sm">
            <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
              <div className="d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle fw-bold fs-14" style={{ width: '28px', height: '28px' }}>
                1
              </div>
              <h6 className="mb-0 fw-bold text-dark fs-14 ms-2">Filter Employees</h6>
            </div>

            <Form.Group className="mb-3">
              <CompanyFilter
                options={companies}
                value={bulkCompanyFilter}
                onChange={(e) => setBulkCompanyFilter(e.target.value)}
                valueKey="id"
                labelKey={(c) => c.name || c.company_name}
              />
            </Form.Group>

            {fields.map((field) => (
              <Form.Group className="mb-3" key={field.queryParamKey}>
                <Form.Label className="fs-12 text-muted fw-semibold mb-1.5">{field.label}</Form.Label>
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
          </div>
        </Col>

        {/* Step 2: Select Employees */}
        <Col lg={6}>
          <div className="d-flex flex-column h-100 bg-light-subtle rounded-3 p-3 border border-light-subtle shadow-sm">
            <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
              <div className="d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle fw-bold fs-14" style={{ width: '28px', height: '28px' }}>
                2
              </div>
              <h6 className="mb-0 fw-bold text-dark fs-14 ms-2">Select Employees</h6>
            </div>

            <div className="flex-grow-1">
              <SearchableCheckboxList
                items={checkboxListItems}
                selectedIds={selectedEmployees}
                onToggle={handleEmployeeToggle}
                onSelectAll={(ids, select) => {
                  if (select) {
                    setSelectedEmployees(prev => {
                      const next = [...prev]
                      ids.forEach(id => {
                        const idStr = String(id)
                        if (!next.includes(idStr)) next.push(idStr)
                      })
                      return next
                    })
                  } else {
                    setSelectedEmployees(prev => prev.filter(id => !ids.includes(String(id))))
                  }
                }}
                onSearchChange={(search) => {
                  setEmployeeSearchTerm(search)
                }}
                placeholder="Search employees in list..."
                maxHeight="320px"
                disabled={loadingEmployees}
                showIdBadge={true}
                emptyText={loadingEmployees ? "Loading employees..." : "No matching employees"}
                gridMinWidth="100%"
                hasMore={hasMoreEmployees}
                onLoadMore={loadMoreEmployees}
                loadMoreLoading={loadingMoreEmployees}
                dropdown={true}
              />
            </div>
          </div>
        </Col>

        {/* Step 3: Define Holiday Days */}
        <Col lg={3}>
          <div className="d-flex flex-column h-100 bg-light-subtle rounded-3 p-3 border border-light-subtle shadow-sm">
            <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
              <div className="d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle fw-bold fs-14" style={{ width: '28px', height: '28px' }}>
                3
              </div>
              <h6 className="mb-0 fw-bold text-dark fs-14 ms-2">Define Holiday Days</h6>
            </div>

            <div className="d-flex flex-column gap-2 overflow-y-auto" style={{ maxHeight: '420px' }}>
              {dayChoices.map(day => {
                const isChecked = selectedDays.includes(day.value)
                return (
                  <div
                    key={day.value}
                    onClick={() => handleBulkDayToggle(day.value)}
                    className={`d-flex align-items-center justify-content-between rounded-3 border list-item-interactive ${
                      isChecked ? 'border-primary bg-primary bg-opacity-10 text-primary fw-semibold' : 'border-light-subtle bg-white text-dark'
                    }`}
                    style={{
                      cursor: 'pointer',
                      transition: 'all 0.2s ease-in-out',
                      padding: '12px 16px',
                    }}
                  >
                    <span className="fs-13">{day.label}</span>
                    {isChecked ? (
                      <IconifyIcon icon="solar:check-circle-bold" className="text-primary fs-18 animate-scale-in" />
                    ) : (
                      <div className="checkbox-outline-custom bg-light-subtle" style={{ border: '2px solid var(--bs-border-color)' }} />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </Col>
      </Row>
    </AppModal>
  )
}

export default BulkUpdateEmployeeSpecificHolidayModal
