'use client'

import React from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const MessFoodingHeaderFilters = ({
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
  const fieldsArray = Array.isArray(fields) ? fields : []

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onClearFilter={onFilterChange}
    >
      <Row className="align-items-end g-2">
        {/* Mandatory Company Filter */}
        <Col xs={12} xl={3} lg={3} md={6}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
          />
        </Col>

        {/* Dynamic & Static Fields (Mess Fooding Setup, Pay Period, Status) */}
        {fieldsArray.map((field) => (
          <Col xs={12} xl={3} lg={3} md={6} key={field.queryParamKey || field.label}>
            <UniversalSearchableDropdown
              label={field.label}
              options={field.options || []}
              fetchOptions={field.fetchOptions}
              value={field.value || ''}
              onChange={(e, payload) => {
                const val = e?.target?.value !== undefined ? e.target.value : e
                onFilterChange(field.queryParamKey, val, payload)
              }}
              placeholder={field.placeholder || `All ${field.label}`}
              showIcon={false}
              disabled={field.disabled || !company}
              valueKey="value"
              labelKey="label"
              hasMore={field.hasMore}
              nextUrl={field.nextUrl}
            />
          </Col>
        ))}
      </Row>

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Create Header"
        createDisabled={!company}
        showReset={true}
        onReset={onResetFilters}
        resetDisabled={activeFilterCount === 0}
        showHistory={canAuditViewModel && Boolean(onOpenHistory)}
        onHistory={onOpenHistory}
      />
    </FilterContainer>
  )
}

export default React.memo(MessFoodingHeaderFilters)
