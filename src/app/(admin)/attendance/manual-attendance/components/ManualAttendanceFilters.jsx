'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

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
  onShowHistory = () => { },
  canShowHistory = false,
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
                <UniversalDatePicker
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
        <Col xs={12}>
          <FilterActionButtons
            showReset={!!company}
            onReset={onResetFilters}
            showHistory={canShowHistory && !!company}
            onHistory={onShowHistory}
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Bulk Update"
            createIcon="solar:refresh-square-broken"
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ManualAttendanceFilters
