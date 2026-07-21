import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

/**
 * RfqFilters
 *
 * Renders the filter section card for RFQs.
 */
const RfqFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  supplierOptions = [],
  raisedRequisitionOptions = [],
  purchaseOrderOptions = [],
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
      key: 'raised_requisition_for_po',
      label: 'Raised Requisition',
      options: raisedRequisitionOptions,
    },
    {
      key: 'po',
      label: 'Purchase Order',
      options: purchaseOrderOptions,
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
  }, [filters, statusOptions, supplierOptions, raisedRequisitionOptions, purchaseOrderOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
            required
            truncateLength={30}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={4} lg={3} xl={2} className="d-flex">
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
            options={supplierOptions}
            value={filters.supplier || ''}
            label="Supplier"
            onChange={(e) => onFilterChange('supplier', e.target.value)}
            placeholder="All Suppliers"
            showIcon={false}
            disabled={!company}
            truncateLength={30}
          />
        </Col>

        {/* Raised Requisition for PO */}
        <Col xs={12} sm={6} md={3} lg={3} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={raisedRequisitionOptions}
            value={filters.raised_requisition_for_po || ''}
            label="Raised Requisition"
            onChange={(e) => onFilterChange('raised_requisition_for_po', e.target.value)}
            placeholder="All Requisitions"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Purchase Order */}
        <Col xs={12} sm={6} md={3} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={purchaseOrderOptions}
            value={filters.po || ''}
            label="Purchase Order"
            onChange={(e) => onFilterChange('po', e.target.value)}
            placeholder="All POs"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} md={3} xl={2} className="d-flex">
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
        <Col xs={12} sm={6} md={3} xl={2} className="d-flex">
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
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              className="d-inline-flex align-items-center gap-1"
              style={{
                height: 38,
                whiteSpace: 'nowrap',
              }}
              disabled={!company}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create RFQ
            </Button>
          )}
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

export default RfqFilters
