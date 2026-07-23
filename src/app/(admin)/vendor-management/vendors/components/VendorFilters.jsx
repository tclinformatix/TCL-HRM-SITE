'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const STATUS_OPTIONS = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' },
]

const ORIGIN_OPTIONS = [
  { label: 'Local', value: 'false' },
  { label: 'Foreign', value: 'true' },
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
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Company"
            options={companyOptions}
            value={company}
            onChange={(event) => onCompanyChange(event.target.value)}
            placeholder="Select Company"
            showIcon={false}
            required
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

      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 38, whiteSpace: 'nowrap' }}
              disabled={!company}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Add Vendor
            </AppButton>
          )}
          <AppButton
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            className="d-inline-flex align-items-center gap-1"
            style={{ height: 38 }}
            disabled={!company}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" />
            Reset
          </AppButton>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default VendorFilters
