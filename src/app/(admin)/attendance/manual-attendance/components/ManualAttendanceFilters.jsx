'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const statusOptions = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'late', label: 'Late' },
  { value: 'half day', label: 'Half Day' },
  { value: 'on leave', label: 'On Leave' },
  { value: 'exchanged leave', label: 'Exchanged Leave' },
  { value: 'holiday', label: 'Holiday' },
]

const ManualAttendanceFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  fields = [],
  filters = {},
  onFilterChange = () => {},
  onResetFilters = () => {},
  activeFilterCount = 0,
  appliedFilters = [],
  canCreate = false,
  onCreateClick = () => {},
}) => {
  const locationField = useMemo(() => fields.find((f) => f.queryParamKey === 'location_id'), [fields])
  const departmentField = useMemo(() => fields.find((f) => f.queryParamKey === 'department_id'), [fields])
  const employeeField = useMemo(() => fields.find((f) => f.queryParamKey === 'employee_id'), [fields])

  const handleRemoveFilter = (key) => {
    // If the key is 'date', we don't clear it because it's mandatory, instead we reset to today.
    if (key === 'date') {
      onFilterChange('date', new Date().toISOString().split('T')[0])
    } else {
      onFilterChange(key, '')
    }
  }

  // Ensure that company filter change clears downstream filters
  const handleCompanySelectChange = (val) => {
    onCompanyChange(val)
  }

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
      onClearFilters={onResetFilters}
    >
      <Row className="align-items-end g-2">
        {/* Company Filter */}
        <Col xs={12} sm={6} md={4} lg={2}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => handleCompanySelectChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {company && (
          <>
            {/* Date Filter */}
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Date</Form.Label>
                <Form.Control
                  type="date"
                  value={filters.date || ''}
                  onChange={(e) => onFilterChange('date', e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  style={{ height: 42 }}
                />
              </Form.Group>
            </Col>

            {/* Location Filter */}
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Location</Form.Label>
                <UniversalSearchableDropdown
                  options={locationField?.options || []}
                  fetchOptions={locationField?.fetchOptions}
                  value={filters.location_id || ''}
                  onChange={(e) => onFilterChange('location_id', e.target.value)}
                  placeholder="All Locations"
                  showIcon={false}
                  isClearable={true}
                  name="location"
                  hasMore={locationField?.hasMore}
                  nextUrl={locationField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Department Filter */}
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Department</Form.Label>
                <UniversalSearchableDropdown
                  options={departmentField?.options || []}
                  fetchOptions={departmentField?.fetchOptions}
                  value={filters.department_id || ''}
                  onChange={(e) => onFilterChange('department_id', e.target.value)}
                  placeholder="All Departments"
                  showIcon={false}
                  isClearable={true}
                  name="department"
                  hasMore={departmentField?.hasMore}
                  nextUrl={departmentField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Employee Filter */}
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Employee</Form.Label>
                <UniversalSearchableDropdown
                  options={employeeField?.options || []}
                  fetchOptions={employeeField?.fetchOptions}
                  value={filters.employee_id || ''}
                  onChange={(e) => onFilterChange('employee_id', e.target.value)}
                  placeholder="All Employees"
                  showIcon={false}
                  isClearable={true}
                  name="employee"
                  hasMore={employeeField?.hasMore}
                  nextUrl={employeeField?.nextUrl}
                />
              </Form.Group>
            </Col>

            {/* Status Filter */}
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Status</Form.Label>
                <UniversalSearchableDropdown
                  options={statusOptions}
                  value={filters.status || ''}
                  onChange={(e) => onFilterChange('status', e.target.value)}
                  placeholder="All Statuses"
                  showIcon={false}
                  isClearable={true}
                  name="status"
                />
              </Form.Group>
            </Col>
          </>
        )}
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          {canCreate && !!company && (
            <AppButton
              variant="primary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onCreateClick}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add Attendance
            </AppButton>
          )}

          {!!company && (
            <AppButton
              variant="outline-secondary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onResetFilters}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </AppButton>
          )}
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ManualAttendanceFilters
