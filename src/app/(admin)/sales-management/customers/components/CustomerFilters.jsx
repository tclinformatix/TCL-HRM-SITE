'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'
import { CUSTOMER_TYPES, HOLD_OPTIONS, STATUS_OPTIONS } from '../utils/helper'

const CustomerFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  groupOptions = [],
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  canCreate = false,
  onCreateClick = () => {},
  canHistory = false,
  onOpenHistory = () => {},
  can = {},
  onBulkUpload,
  onBulkHistory,
}) => {
  const filterMeta = useMemo(
    () => [
      { key: 'customer_type', label: 'Type', options: CUSTOMER_TYPES },
      { key: 'customer_group', label: 'Group', options: groupOptions },
      { key: 'credit_hold', label: 'Credit', options: HOLD_OPTIONS },
      { key: 'is_active', label: 'Status', options: STATUS_OPTIONS },
    ],
    [groupOptions],
  )

  const appliedFilters = useMemo(
    () =>
      filterMeta
        .filter(({ key }) => filters[key])
        .map(({ key, label, options }) => ({
          key,
          label,
          value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
        })),
    [filterMeta, filters],
  )

  return (
    <FilterContainer
      activeFilterCount={appliedFilters.length}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => onFilterChange(key, '')}
    >
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter options={companyOptions} value={company} onChange={(e) => onCompanyChange(e.target.value)} />
        </Col>
        {filterMeta.map(({ key, label, options }) => (
          <Col xs={12} sm={6} md={4} lg={2} className="d-flex" key={key}>
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              label={label}
              options={options}
              value={filters[key] || ''}
              onChange={(e) => onFilterChange(key, e.target.value)}
              placeholder={`All ${label === 'Status' ? 'Statuses' : `${label}s`}`}
              showIcon={false}
              disabled={!company}
            />
          </Col>
        ))}
      </Row>

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Add Customer"
        createDisabled={!company}
        showReset
        onReset={onClearFilters}
        resetDisabled={appliedFilters.length === 0}
        showHistory={canHistory}
        onHistory={onOpenHistory}
      >
        <BulkActionsDropdown can={can} onUpload={onBulkUpload} onHistory={onBulkHistory} disabled={!company} />
      </FilterActionButtons>
    </FilterContainer>
  )
}

export default CustomerFilters
