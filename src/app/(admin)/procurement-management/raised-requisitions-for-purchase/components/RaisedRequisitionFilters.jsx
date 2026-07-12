import { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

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
options: requisitionOptions 
},
    {
 key: 'status',
label: 'Status',
options: statusOptions 
},
    {
 key: 'date_from',
label: 'Date From',
options: null 
},
    {
 key: 'date_to',
label: 'Date To',
options: null 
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
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
            required
          />
        </Col>

        {/* Requisition */}
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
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
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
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
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date From</Form.Label>
            <Form.Control
              type="date"
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              style={{ height: 38 }}
              disabled={!company}
            />
          </div>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date To</Form.Label>
            <Form.Control
              type="date"
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              style={{ height: 38 }}
              disabled={!company}
            />
          </div>
        </Col>
      </Row>

      {/* Action Buttons */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              disabled={!company}
              icon="solar:add-circle-broken"
            >
              Raise Requisition
            </AppButton>
          )}
          <AppButton
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            disabled={!company}
            icon="solar:restart-broken"
          >
            Reset
          </AppButton>
          <ModelHistoryButton
            show={canAuditViewModel}
            onClick={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default RaisedRequisitionFilters
