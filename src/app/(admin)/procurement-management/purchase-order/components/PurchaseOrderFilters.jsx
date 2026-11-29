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
 * PurchaseOrderFilters
 *
 * Renders the filter section card for Purchase Orders with dropdowns for:
 * Company, Status, Supplier, RFQ, Raised For PO, Date From, Date To.
 */
const PurchaseOrderFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  supplierOptions = [],
  supplierDropdown = {},
  rfqOptions = [],
  rfqDropdown = {},
  raisedForPoOptions = [],
  raisedForPoDropdown = {},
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

  const creationTypeOptions = [
    {
      value: 'direct',
      label: 'Direct',
    },
    {
      value: 'from_raised_po',
      label: 'From Raised PO',
    },
    {
      value: 'from_requisition',
      label: 'From Requisition',
    },
  ]

  // Who the purchase is settled with. The two shapes behave differently all the
  // way through — one is billed by a supplier, the other reimbursed to a buyer —
  // so they are worth separating in a list.
  const settlementOptions = [
    { value: 'SUPPLIER', label: 'Supplier (on credit)' },
    { value: 'EMPLOYEE', label: 'Employee paid cash' },
  ]

  const filterFieldMeta = [
    {
      key: 'status',
      label: 'Status',
      options: statusOptions,
    },
    {
      key: 'supplier',
      label: 'Supplier',
      options: supplierOptions,
    },
    {
      key: 'rfq',
      label: 'RFQ',
      options: rfqOptions,
    },
    {
      key: 'raised_for_po',
      label: 'Raised Requisition',
      options: raisedForPoOptions,
    },
    {
      key: 'po_creation_type',
      label: 'Creation Type',
      options: creationTypeOptions,
    },
    {
      key: 'settlement_mode',
      label: 'Settlement',
      options: settlementOptions,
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
  }, [filters, statusOptions, supplierOptions, rfqOptions, raisedForPoOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            truncateLength={30}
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

        {/* Supplier */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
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

        {/* Raised For PO */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            {...raisedForPoDropdown}
            options={raisedForPoOptions}
            value={filters.raised_for_po || ''}
            label="Raised Requisition"
            onChange={(e) => onFilterChange('raised_for_po', e.target.value)}
            placeholder="All Raised Requisitions"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Creation Type */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={creationTypeOptions}
            value={filters.po_creation_type || ''}
            label="Creation Type"
            onChange={(e) => onFilterChange('po_creation_type', e.target.value)}
            placeholder="All Types"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Settlement */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={settlementOptions}
            value={filters.settlement_mode || ''}
            label="Settlement"
            onChange={(e) => onFilterChange('settlement_mode', e.target.value)}
            placeholder="All"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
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
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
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
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create Purchase Order"
            createDisabled={!company}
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

export default PurchaseOrderFilters
