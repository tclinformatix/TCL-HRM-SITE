'use client'

import React from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const MessFoodingFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  fields = [],
  onFilterChange,
  onResetFilters,
  activeFilterCount = 0,
  appliedFilters = [],
  canCreate = false,
  canAuditViewModel = false,
  onCreateClick,
  onOpenHistory,
}) => {
  const handleRemoveFilter = (key) => {
    onFilterChange?.(key, '')
  }

  const locationField =
    fields.find((f) => f.queryParamKey === 'location_id') ||
    fields.find((f) => f.key === 'location')

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
      onClearAll={onResetFilters}
    >
      <Row className="align-items-end g-2">
        <Col xs={12} xl={4} lg={5} md={6}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey="name"
            placeholder="Select Company"
          />
        </Col>

        {locationField && (
          <Col xs={12} xl={4} lg={5} md={6}>
            <UniversalSearchableDropdown
              label={locationField.label || 'Location'}
              options={locationField.options}
              fetchOptions={locationField.fetchOptions}
              value={locationField.value}
              onChange={(e, payload) => onFilterChange(locationField.queryParamKey, e.target.value, payload)}
              placeholder={locationField.placeholder || 'All Locations'}
              showIcon={false}
              disabled={locationField.disabled || !company}
              valueKey="value"
              labelKey="label"
              hasMore={locationField.hasMore}
              nextUrl={locationField.nextUrl}
            />
          </Col>
        )}
      </Row>

      <FilterActionButtons
        showReset
        onReset={onResetFilters}
        resetDisabled={activeFilterCount === 0}
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Create Mess Fooding Config"
        createDisabled={!company}
        showHistory={canAuditViewModel}
        onHistory={onOpenHistory}
      />
    </FilterContainer>
  )
}

export default React.memo(MessFoodingFilters)
