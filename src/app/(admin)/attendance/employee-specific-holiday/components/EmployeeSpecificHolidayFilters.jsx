'use client'

import React from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const EmployeeSpecificHolidayFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  fields = [],
  onFilterChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => {},
  onBulkUpdateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  activeFilterCount = 0,
  appliedFilters = [],
}) => {
  const handleRemoveFilter = (key) => {
    onFilterChange(key, '')
  }

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      onClearFilters={onResetFilters}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
    >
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

        {fields.map((field) => (
          <Col xs={12} sm={6} md={3} lg={2} key={field.queryParamKey}>
            <UniversalSearchableDropdown
              label={field.label}
              options={field.options}
              fetchOptions={field.fetchOptions}
              value={field.value}
              onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
              placeholder={field.placeholder}
              showIcon={true}
              disabled={field.disabled || !company}
              valueKey="value"
              labelKey="label"
              icon="solar:calendar-minimalistic-broken"
              hasMore={field.hasMore}
              nextUrl={field.nextUrl}
            />
          </Col>
        ))}
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          {canCreate && !!company && (
            <AppButton variant="info" onClick={onBulkUpdateClick} className="me-2">
              <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1" />
              Bulk Update
            </AppButton>
          )}
          <FilterActionButtons
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Add Holiday"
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

export default EmployeeSpecificHolidayFilters
