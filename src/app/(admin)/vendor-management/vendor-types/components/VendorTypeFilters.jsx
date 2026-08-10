'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const VENDOR_TYPE_STATUS_OPTIONS = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' },
]

const VendorTypeFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  status = '',
  onStatusChange = () => {},
  onClearFilters = () => {},
  canCreate = false,
  onCreateClick = () => {},
}) => {
  const appliedFilters = useMemo(() => {
    if (status === '' || status === null || status === undefined) return []
    return [{
      key: 'is_active',
      label: 'Status',
      value: VENDOR_TYPE_STATUS_OPTIONS.find((option) => String(option.value) === String(status))?.label ?? status,
    }]
  }, [status])

  return (
    <FilterContainer
      activeFilterCount={appliedFilters.length}
      appliedFilters={appliedFilters}
      onRemoveFilter={() => onStatusChange('')}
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
            label="Status"
            options={VENDOR_TYPE_STATUS_OPTIONS}
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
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
        createLabel="Create Vendor Type"
        createDisabled={!company}
        showReset={true}
        onReset={onClearFilters}
        resetDisabled={appliedFilters.length === 0}
      />
    </FilterContainer>
  )
}

export default VendorTypeFilters
