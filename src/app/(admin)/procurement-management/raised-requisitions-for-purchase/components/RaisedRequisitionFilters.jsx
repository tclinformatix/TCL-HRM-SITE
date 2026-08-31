import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ResetButton from '@/components/ui/buttons/ResetButton'

/**
 * RaisedRequisitionFilters
 *
 * Renders the filter card with dropdowns for company, requisition, status,
 * date_from, plus Reset, Create, and History action buttons.
 */
const RaisedRequisitionFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  requisitionOptions = [],
  statusOptions = [],
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  preActions = null,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const filterFieldMeta = [
    {
      key: 'requisition',
      label: 'Requisition',
      options: requisitionOptions,
    },
    {
      key: 'status',
      label: 'Status',
      options: statusOptions,
    },
    {
      key: 'date_from',
      label: 'Date From',
      options: null,
    },
    {
      key: 'date_to',
      label: 'Date To',
      options: null,
    },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options ? (options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key]) : filters[key],
      }))
  }, [filters, requisitionOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} xl={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* Requisition */}
        <Col xs={12} sm={6} md={4} xl={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={requisitionOptions}
            value={filters.requisition || ''}
            label="Requisition"
            onChange={(e) => onFilterChange('requisition', e.target.value)}
            placeholder="All Requisitions"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={4} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={filters.status || ''}
            label="Status"
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="All Statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} md={4} xl={2} className="d-flex">
          <UniversalDatePicker
            className="h-100 w-100 d-flex flex-column"
            value={filters.date_from || ''}
            onChange={(e) => onFilterChange('date_from', e.target.value)}
            label="Date From"
            name="date_from"
            disabled={!company}
          />
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={4} xl={2} className="d-flex">
          <UniversalDatePicker
            className="h-100 w-100 d-flex flex-column"
            value={filters.date_to || ''}
            onChange={(e) => onFilterChange('date_to', e.target.value)}
            label="Date To"
            name="date_to"
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Reset Button on bottom right of filter panel with default height */}
      <div className="d-flex justify-content-end align-items-center mt-2 pt-1">
        <ResetButton
          variant="outline-secondary"
          onClick={onClearFilters}
          disabled={activeFilterCount === 0}
        />
      </div>

      {/* Action Buttons */}
      <FilterActionButtons
        preActions={preActions}
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Raise Requisition"
        createDisabled={!company}
        showReset={false}
        showHistory={canAuditViewModel}
        onHistory={onOpenHistory}
      />
    </FilterContainer>
  )
}

export default RaisedRequisitionFilters
