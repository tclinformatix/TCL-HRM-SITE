import { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

/**
 * SupplierQuotationFilters
 *
 * Renders the filter card with dropdowns for company, RFQ, supplier, status,
 * date_from, date_to, plus Reset and History action buttons.
 */
const SupplierQuotationFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  rfqOptions = [],
  supplierOptions = [],
  statusOptions = [],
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
 key: 'rfq',
label: 'RFQ',
options: rfqOptions 
},
    {
 key: 'supplier',
label: 'Supplier',
options: supplierOptions 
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
  }, [filters, rfqOptions, supplierOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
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

        {/* RFQ */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={rfqOptions}
            value={filters.rfq || ''}
            label="RFQ"
            onChange={(e) => onFilterChange('rfq', e.target.value)}
            placeholder="All RFQs"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Supplier */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={supplierOptions}
            value={filters.supplier || ''}
            label="Supplier"
            onChange={(e) => onFilterChange('supplier', e.target.value)}
            placeholder="All Suppliers"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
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
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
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
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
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
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
          <ModelHistoryButton
            show={canAuditViewModel}
            onClick={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default SupplierQuotationFilters
