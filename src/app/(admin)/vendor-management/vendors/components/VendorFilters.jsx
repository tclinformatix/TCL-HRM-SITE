'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const STATUS_OPTIONS = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' },
]

const ORIGIN_OPTIONS = [
  { label: 'Local', value: 'false' },
  { label: 'Foreign', value: 'true' },
]

// A local shop is a seller quick-added from a purchase form — real enough to buy
// from for cash, but not yet a supplier the company can be billed by.
const SHOP_OPTIONS = [
  { label: 'Local shops', value: 'true' },
  { label: 'Full suppliers', value: 'false' },
]

const VendorFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  typeOptions = [],
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  canCreate = false,
  onCreateClick = () => {},
}) => {
  const filterMeta = useMemo(
    () => [
      { key: 'type_code', label: 'Vendor Type', options: typeOptions },
      { key: 'is_foreign', label: 'Origin', options: ORIGIN_OPTIONS },
      { key: 'is_active', label: 'Status', options: STATUS_OPTIONS },
      { key: 'is_local_shop', label: 'Vendor kind', options: SHOP_OPTIONS },
    ],
    [typeOptions],
  )

  const appliedFilters = useMemo(
    () =>
      filterMeta
        .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
        .map(({ key, label, options }) => ({
          key,
          label,
          value: options.find((option) => String(option.value) === String(filters[key]))?.label ?? filters[key],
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
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(event) => onCompanyChange(event.target.value)}
            placeholder="Select Company"
            truncateLength={30}
          />
        </Col>

        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Vendor Type"
            options={typeOptions}
            value={filters.type_code || ''}
            onChange={(event) => onFilterChange('type_code', event.target.value)}
            placeholder="All Vendor Types"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Vendor Kind"
            options={SHOP_OPTIONS}
            value={filters.is_local_shop || ''}
            onChange={(event) => onFilterChange('is_local_shop', event.target.value)}
            placeholder="All Vendors"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Origin"
            options={ORIGIN_OPTIONS}
            value={filters.is_foreign || ''}
            onChange={(event) => onFilterChange('is_foreign', event.target.value)}
            placeholder="All Origins"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Status"
            options={STATUS_OPTIONS}
            value={filters.is_active || ''}
            onChange={(event) => onFilterChange('is_active', event.target.value)}
            placeholder="All Statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Add Vendor"
        createDisabled={!company}
        showReset={true}
        onReset={onClearFilters}
        resetDisabled={appliedFilters.length === 0}
      />
    </FilterContainer>
  )
}

export default VendorFilters
