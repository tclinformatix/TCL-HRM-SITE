import { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const VoucherFilters = ({
  company = '',
  companyOptions = [],
  onCompanyChange = () => {},
  filters = {},
  onFilterChange = () => {},
  journalOptions = [],
  statusOptions = [],
  onResetFilter = () => {},
  canResetFilter = false,
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'search' && v).length
  }, [filters])

  const filterFieldMeta = [
    {
 key: 'journal_id',
label: 'Voucher Type',
options: journalOptions 
},
    {
 key: 'start_date',
label: 'Date From',
options: null 
},
    {
 key: 'end_date',
label: 'Date To',
options: null 
},
    {
 key: 'status',
label: 'Status',
options: statusOptions 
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
  }, [filters, journalOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            required
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company…"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={journalOptions}
            value={filters.journal_id || ''}
            label="Voucher Type"
            onChange={(e) => onFilterChange('journal_id', e.target.value)}
            placeholder="All journals"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col xs={6} sm={6} md={2} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date From</Form.Label>
            <Form.Control
              type="date"
              value={filters.start_date || ''}
              onChange={(e) => onFilterChange('start_date', e.target.value)}
              disabled={!company}
              style={{ height: 38 }}
            />
          </div>
        </Col>
        <Col xs={6} sm={6} md={2} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date To</Form.Label>
            <Form.Control
              type="date"
              value={filters.end_date || ''}
              onChange={(e) => onFilterChange('end_date', e.target.value)}
              disabled={!company}
              style={{ height: 38 }}
            />
          </div>
        </Col>
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={statusOptions}
            value={filters.status || ''}
            label="Status"
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="All statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onCreateClick}
              disabled={!company}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Voucher
            </AppButton>
          )}
          <AppButton
            variant="outline-secondary"
            size="sm"
            className="d-inline-flex align-items-center gap-1"
            onClick={onResetFilter}
            disabled={!company || !canResetFilter}
            style={{ height: 38 }}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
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

export default VoucherFilters
