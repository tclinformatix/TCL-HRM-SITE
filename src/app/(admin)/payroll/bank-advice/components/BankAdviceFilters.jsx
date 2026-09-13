'use client'

import React, { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import AppButton from '@/components/ui/AppButton'
import { ADVICE_STATUSES } from '@/utils/bankAdviceApi'
import formatDate from '@/utils/formatDate'

/**
 * BankAdviceFilters
 *
 * Global design filter container for Bank Advice with company selector,
 * status dropdown, date range pickers, clear filters, and templates button.
 */
const BankAdviceFilters = ({
  companyOptions = [],
  companyId = '',
  onCompanyChange = () => {},
  status = '',
  onStatusChange = () => {},
  fromDate = '',
  onFromDateChange = () => {},
  toDate = '',
  onToDateChange = () => {},
  onResetFilters = () => {},
  onTemplatesClick = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (status) count++
    if (fromDate) count++
    if (toDate) count++
    return count
  }, [status, fromDate, toDate])

  const appliedFilters = useMemo(() => {
    const list = []
    if (status) {
      const match = ADVICE_STATUSES.find((s) => s.value === status)
      list.push({
        key: 'status',
        label: 'Status',
        value: match?.label || status,
      })
    }
    if (fromDate) {
      list.push({
        key: 'fromDate',
        label: 'From Date',
        value: formatDate(fromDate),
      })
    }
    if (toDate) {
      list.push({
        key: 'toDate',
        label: 'To Date',
        value: formatDate(toDate),
      })
    }
    return list
  }, [status, fromDate, toDate])

  const handleRemoveFilter = (key) => {
    if (key === 'status') onStatusChange('')
    if (key === 'fromDate') onFromDateChange('')
    if (key === 'toDate') onToDateChange('')
  }

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
      onClearFilters={onResetFilters}
    >
      <Row className="align-items-end g-2">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={3}>
          <CompanyFilter
            options={companyOptions}
            value={companyId}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey="name"
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={4} lg={3}>
          <Form.Group>
            <UniversalSearchableDropdown
              label="Status"
              options={ADVICE_STATUSES}
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              placeholder="All Statuses"
              showIcon={false}
              isClearable={true}
              disabled={!companyId}
            />
          </Form.Group>
        </Col>

        {/* From Date */}
        <Col xs={12} sm={6} md={2} lg={3}>
          <UniversalDatePicker
            label="Date From"
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            max={toDate || undefined}
            disabled={!companyId}
          />
        </Col>

        {/* To Date */}
        <Col xs={12} sm={6} md={2} lg={3}>
          <UniversalDatePicker
            label="Date To"
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            min={fromDate || undefined}
            disabled={!companyId}
          />
        </Col>
      </Row>

      <Row className="mt-3">
        <FilterActionButtons
          showReset={Boolean(companyId)}
          onReset={onResetFilters}
          resetDisabled={activeFilterCount === 0}
        >
          <AppButton
            variant="outline-primary"
            icon="solar:document-add-broken"
            onClick={onTemplatesClick}
          >
            Templates
          </AppButton>
        </FilterActionButtons>
      </Row>
    </FilterContainer>
  )
}

export default BankAdviceFilters
