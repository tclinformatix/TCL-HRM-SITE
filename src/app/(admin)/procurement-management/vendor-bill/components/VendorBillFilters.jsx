import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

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
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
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

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Create Vendor Bill"
        createDisabled={!company}
        showReset={true}
        onReset={onClearFilters}
        resetDisabled={activeFilterCount === 0}
        showHistory={canAuditViewModel}
        onHistory={onOpenHistory}
      />
    </FilterContainer>
  )
}

export default VendorBillFilters
