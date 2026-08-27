'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { manualTaxApi } from '../utils/manualTaxApi'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const ManualTaxFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  location = '',
  onLocationChange = () => {},
  department = '',
  onDepartmentChange = () => {},
  designation = '',
  onDesignationChange = () => {},
  employee = '',
  onEmployeeChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (location) count++
    if (department) count++
    if (designation) count++
    if (employee) count++
    return count
  }, [location, department, designation, employee])

  const {
    fields,
    handleFilterChange,
  } = useDependencyDropdowns(
    manualTaxApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      location: {
        value: location,
        dependsOn: 'company',
        apiKey: 'location',
        queryParamKey: 'location_id',
        responseKey: 'locations',
        searchParam: 'location_search',
        pageParam: 'locations_page',
        label: 'Location',
        valueKey: 'id',
        labelKey: (loc) => (loc.location_code ? `${loc.location_code} - ${loc.name}` : loc.name),
      },
      department: {
        value: department,
        dependsOn: 'company',
        optionalDependsOn: 'location',
        apiKey: 'department',
        queryParamKey: 'department_id',
        responseKey: 'departments',
        searchParam: 'department_search',
        pageParam: 'departments_page',
        label: 'Department',
        valueKey: 'id',
        labelKey: (dept) => (dept.department_code ? `${dept.department_code} - ${dept.name}` : dept.name),
      },
      designation: {
        value: designation,
        dependsOn: 'company',
        optionalDependsOn: 'department',
        apiKey: 'designation',
        queryParamKey: 'designation_id',
        responseKey: 'designations',
        searchParam: 'designation_search',
        pageParam: 'designations_page',
        label: 'Designation',
        valueKey: 'id',
        labelKey: (des) => (des.designation_code ? `${des.designation_code} - ${des.title}` : des.title),
      },
      employee: {
        value: employee,
        dependsOn: 'company',
        optionalDependsOn: ['location', 'department', 'designation'],
        apiKey: 'employee',
        queryParamKey: 'employee_id',
        responseKey: 'employees',
        searchParam: 'employee_search',
        pageParam: 'employees_page',
        label: 'Employee',
        valueKey: 'employee_id',
        labelKey: (emp) => `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ')}`,
      },
    },
    { syncUrl: false }
  )

  const locationField = fields.find((f) => f.queryParamKey === 'location_id')
  const departmentField = fields.find((f) => f.queryParamKey === 'department_id')
  const designationField = fields.find((f) => f.queryParamKey === 'designation_id')
  const employeeField = fields.find((f) => f.queryParamKey === 'employee_id')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} onClearFilters={onResetFilters}>
      <Row className="align-items-end g-2">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={2}>
          <CompanyFilter
            options={companies}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {company && (
          <>
            {/* Location */}
            <Col xs={12} sm={6} md={4} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Location</Form.Label>
                <UniversalSearchableDropdown
                  options={locationField?.options || []}
                  fetchOptions={locationField?.fetchOptions}
                  value={location}
                  onChange={(e) => {
                    onLocationChange(e.target.value)
                    handleFilterChange('location_id', e.target.value)
                  }}
                  placeholder="All Locations"
                  showIcon={false}
                  isClearable={true}
                  name="location"
                  hasMore={locationField?.hasMore}
                  nextUrl={locationField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Department */}
            <Col xs={12} sm={6} md={4} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Department</Form.Label>
                <UniversalSearchableDropdown
                  options={departmentField?.options || []}
                  fetchOptions={departmentField?.fetchOptions}
                  value={department}
                  onChange={(e) => {
                    onDepartmentChange(e.target.value)
                    handleFilterChange('department_id', e.target.value)
                  }}
                  placeholder="All Departments"
                  showIcon={false}
                  isClearable={true}
                  name="department"
                  hasMore={departmentField?.hasMore}
                  nextUrl={departmentField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Designation */}
            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Designation</Form.Label>
                <UniversalSearchableDropdown
                  options={designationField?.options || []}
                  fetchOptions={designationField?.fetchOptions}
                  value={designation}
                  onChange={(e) => {
                    onDesignationChange(e.target.value)
                    handleFilterChange('designation_id', e.target.value)
                  }}
                  placeholder="All Designations"
                  showIcon={false}
                  isClearable={true}
                  name="designation"
                  hasMore={designationField?.hasMore}
                  nextUrl={designationField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Employee */}
            <Col xs={12} sm={6} md={4} lg={3}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Employee</Form.Label>
                <UniversalSearchableDropdown
                  options={employeeField?.options || []}
                  fetchOptions={employeeField?.fetchOptions}
                  value={employee}
                  onChange={(e) => {
                    onEmployeeChange(e.target.value)
                    handleFilterChange('employee_id', e.target.value)
                  }}
                  placeholder="All Employees"
                  showIcon={false}
                  isClearable={true}
                  name="employee"
                  hasMore={employeeField?.hasMore}
                  nextUrl={employeeField?.nextUrl}
                />
              </Form.Group>
            </Col>
          </>
        )}
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          <FilterActionButtons
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Add Manual Tax"
            showReset={!!company}
            onReset={onResetFilters}
            resetDisabled={isResetDisabled}
            showHistory={canAuditViewModel && !!company}
            onHistory={onOpenHistory}
            className="d-flex gap-2"
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ManualTaxFilters
