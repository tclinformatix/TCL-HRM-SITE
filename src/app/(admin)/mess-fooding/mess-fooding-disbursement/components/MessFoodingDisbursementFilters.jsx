'use client'

import React from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const MessFoodingDisbursementFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  fields = [],
  startDate = '',
  endDate = '',
  minDate = '',
  maxDate = '',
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
        {/* 1. Mandatory Company Filter */}
        <Col xs={12} xl={3} lg={3} md={6}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
          />
        </Col>

        {/* 2. Dynamic Dropdown Fields (Pay Period, Mess Fooding Header, Location) */}
        {fieldsArray.map((field) => (
          <Col xs={12} xl={3} lg={3} md={6} key={field.queryParamKey || field.label}>
            <UniversalSearchableDropdown
              label={field.label}
              options={field.options || []}
              fetchOptions={field.fetchOptions}
              value={field.value || ''}
              onChange={(e, payload) => {
                const val = e?.target?.value !== undefined ? e.target.value : e
                if (field.queryParamKey === 'pay_period_id' && !val) return
                onFilterChange(field.queryParamKey, val, payload)
              }}
              placeholder={field.placeholder || (field.queryParamKey === 'pay_period_id' ? 'Select Pay Period' : `All ${field.label}`)}
              showIcon={false}
              disabled={field.disabled || !company}
              valueKey="value"
              labelKey="label"
              hasMore={field.hasMore}
              nextUrl={field.nextUrl}
              isClearable={field.queryParamKey !== 'pay_period_id'}
            />
          </Col>
        ))}

        {/* 3. Date Range Filters */}
        <Col xs={12} xl={3} lg={3} md={6}>
          <UniversalDatePicker
            label="Start Date"
            value={startDate}
            min={minDate}
            max={endDate || maxDate}
            onChange={(e) => onFilterChange('start_date', e.target.value)}
            disabled={!company}
          />
        </Col>

        <Col xs={12} xl={3} lg={3} md={6}>
          <UniversalDatePicker
            label="End Date"
            value={endDate}
            min={startDate || minDate}
            max={maxDate}
            onChange={(e) => onFilterChange('end_date', e.target.value)}
            disabled={!company}
          />
        </Col>
      </Row>

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Add Disbursement"
        createDisabled={!company}
        showReset={true}
        onReset={onResetFilters}
        resetDisabled={activeFilterCount === 0}
        showHistory={Boolean(onOpenHistory)}
        onHistory={onOpenHistory}
      />
    </FilterContainer>
  )
}

export default React.memo(MessFoodingDisbursementFilters)
