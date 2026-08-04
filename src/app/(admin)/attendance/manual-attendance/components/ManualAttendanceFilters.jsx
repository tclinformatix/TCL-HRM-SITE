'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const ManualAttendanceFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  fields = [],
  filters = {},
  onFilterChange = () => { },
  onResetFilters = () => { },
  activeFilterCount = 0,
  appliedFilters = [],
  canCreate = false,
  onCreateClick = () => { },
  selectedEmployeeLabel = '',
}) => {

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

            {/* Dynamically Rendered Dropdown Filters */}
            {fields.map((field) => {
              if (field.queryParamKey === 'date') return null

              return (
                <Col xs={12} sm={6} md={3} lg={2} key={field.queryParamKey}>
                  <Form.Group>
                    <Form.Label className="fs-12 text-muted fw-semibold">{field.label}</Form.Label>
                    <UniversalSearchableDropdown
                      options={field.options || []}
                      fetchOptions={field.fetchOptions}
                      value={field.value || ''}
                      onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
                      placeholder={`All ${field.label}${field.label.endsWith('s') ? 'es' : 's'}`}
                      showIcon={false}
                      isClearable={true}
                      name={field.queryParamKey.replace('_id', '')}
                      hasMore={field.hasMore}
                      nextUrl={field.nextUrl}
                      disabled={field.disabled}
                      initialLabel={field.queryParamKey === 'employee_id' ? selectedEmployeeLabel : undefined}
                    />
                  </Form.Group>
                </Col>
              )
            })}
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
              <IconifyIcon icon="solar:refresh-square-broken" className="fs-16" /> Bulk Update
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
