import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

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
  rfqDropdown = {},
  supplierOptions = [],
  supplierDropdown = {},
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
      options: rfqOptions,
    },
    {
      key: 'supplier',
      label: 'Supplier',
      options: supplierOptions,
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
  }, [filters, rfqOptions, supplierOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* RFQ */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            {...rfqDropdown}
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
            {...supplierDropdown}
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
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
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

      {/* Action Buttons */}
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showReset={true}
            onReset={onClearFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default SupplierQuotationFilters
