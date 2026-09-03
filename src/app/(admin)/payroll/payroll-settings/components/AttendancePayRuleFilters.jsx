'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const ACTIVE_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

const AttendancePayRuleFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  status = '',
  onStatusChange = () => {},
  locationOptions = [],
  locationId = '',
  onLocationChange = () => {},
  locationLoading = false,
  onLocationSearch = null,
  departmentOptions = [],
  departmentId = '',
  onDepartmentChange = () => {},
  departmentLoading = false,
  onDepartmentSearch = null,
  isActive = '',
  onIsActiveChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  preActions = null,
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (status) count++
    if (locationId) count++
    if (departmentId) count++
    if (isActive) count++
    return count
  }, [status, locationId, departmentId, isActive])

  return (
    <FilterContainer activeFilterCount={activeFilterCount} onClearFilters={onResetFilters}>
      <Row className="align-items-end g-2">
        <Col xs={12} sm={6} md={4} lg={3}>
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
            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Attendance Status</Form.Label>
                <UniversalSearchableDropdown
                  options={statusOptions}
                  value={status}
                  onChange={(e) => onStatusChange(e.target.value)}
                  placeholder="All Statuses"
                  showIcon={false}
                  isClearable={true}
                  name="status"
                />
              </Form.Group>
            </Col>

            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Location</Form.Label>
                <UniversalSearchableDropdown
                  options={locationOptions}
                  value={locationId}
                  onChange={(e) => onLocationChange(e.target.value)}
                  loading={locationLoading}
                  serverSearch={!!onLocationSearch}
                  onSearchChange={onLocationSearch || undefined}
                  placeholder="All Locations"
                  showIcon={false}
                  isClearable={true}
                  name="location_id"
                />
              </Form.Group>
            </Col>

            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Department</Form.Label>
                <UniversalSearchableDropdown
                  options={departmentOptions}
                  value={departmentId}
                  onChange={(e) => onDepartmentChange(e.target.value)}
                  loading={departmentLoading}
                  serverSearch={!!onDepartmentSearch}
                  onSearchChange={onDepartmentSearch || undefined}
                  placeholder="All Departments"
                  showIcon={false}
                  isClearable={true}
                  name="department_id"
                />
              </Form.Group>
            </Col>

            <Col xs={12} sm={6} md={3} lg={2}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Rule Status</Form.Label>
                <UniversalSearchableDropdown
                  options={ACTIVE_OPTIONS}
                  value={isActive}
                  onChange={(e) => onIsActiveChange(e.target.value)}
                  placeholder="All"
                  showIcon={false}
                  isClearable={true}
                  name="is_active"
                />
              </Form.Group>
            </Col>
          </>
        )}
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          <FilterActionButtons
            preActions={preActions}
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Create Attendance Rule"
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

export default AttendancePayRuleFilters
