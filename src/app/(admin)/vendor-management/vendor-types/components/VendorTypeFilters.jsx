'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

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
              Create Vendor Type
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

export default VendorTypeFilters
