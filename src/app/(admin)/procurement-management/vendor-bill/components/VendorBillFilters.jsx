import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'

const VendorBillFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  matchStatusOptions = [],
  supplierOptions = [],
  canCreate = false,
  canResetFilter = false,
  onCreateClick = () => {},
}) => {
  const filterFields = useMemo(
    () => [
      {
 key: 'status',
label: 'Status',
options: statusOptions 
},
      {
 key: 'match_status',
label: 'Match Status',
options: matchStatusOptions 
},
      {
 key: 'supplier',
label: 'Supplier',
options: supplierOptions 
},
    ],
    [statusOptions, matchStatusOptions, supplierOptions],
  )

  const appliedFilters = useMemo(
    () => filterFields
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options
          ? options.find((option) => String(option.value) === String(filters[key]))?.label ?? filters[key]
          : filters[key],
      })),
    [filterFields, filters],
  )

  const activeFilterCount = appliedFilters.length

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => onFilterChange(key, '')}
    >
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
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
            options={statusOptions}
            value={filters.status || ''}
            label="Status"
            onChange={(event) => onFilterChange('status', event.target.value)}
            placeholder="All Statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={matchStatusOptions}
            value={filters.match_status || ''}
            label="Match Status"
            onChange={(event) => onFilterChange('match_status', event.target.value)}
            placeholder="All Match States"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={supplierOptions}
            value={filters.supplier || ''}
            label="Supplier"
            onChange={(event) => onFilterChange('supplier', event.target.value)}
            placeholder="All Suppliers"
            showIcon={false}
            disabled={!company}
          />
        </Col>

      </Row>

      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              className="d-inline-flex align-items-center gap-1"
              style={{
 height: 38,
whiteSpace: 'nowrap' 
}}
              disabled={!company}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Vendor Bill
            </Button>
          )}
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company || !canResetFilter}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default VendorBillFilters
