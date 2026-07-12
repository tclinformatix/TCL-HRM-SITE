import { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { REQUISITION_STATUSES, PRIORITY_OPTIONS } from '../utils/helper'

/**
 * RequisitionFilters
 *
 * Renders the filter card with dropdowns for project, status, priority,
 * creator, date range, plus Clear and History action buttons.
 */
const RequisitionFilters = ({
  filters,
  onFilterChange,
  onClearFilters,
  projectOptions,
  creatorOptions,
  canAuditViewModel,
  onOpenHistory,
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  priorityOptions = [],
  canCreate = false,
  onCreateRequisition,
  createLabel = 'Create Requisition',
}) => {
  const activeFilterCount = useMemo(
    () =>
      Object.entries(filters).filter(
        ([k, v]) => k !== 'search' && k !== 'company' && v !== '' && v !== null && v !== undefined,
      ).length,
    [filters],
  )

  const filterFieldMeta = [
    {
 key: 'project',
label: 'Project',
options: projectOptions 
},
    {
 key: 'status',
label: 'Status',
options: statusOptions 
},
    {
 key: 'priority',
label: 'Priority',
options: priorityOptions 
},
    {
 key: 'created_by',
label: 'Created By',
options: creatorOptions 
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
  }, [filters, projectOptions, statusOptions, priorityOptions, creatorOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
          />
        </Col>

        {/* Project */}
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={projectOptions}
            value={filters.project}
            label="Project"
            onChange={(e) => onFilterChange('project', e.target.value)}
            placeholder="All projects"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={2} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={statusOptions}
            value={filters.status}
            label="Status"
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="All statuses"
            showIcon={false}
          />
        </Col>

        {/* Priority */}
        <Col xs={12} sm={6} md={2} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={priorityOptions}
            value={filters.priority}
            label="Priority"
            onChange={(e) => onFilterChange('priority', e.target.value)}
            placeholder="All priorities"
            showIcon={false}
          />
        </Col>

        {/* Creator */}
        <Col xs={12} sm={6} md={2} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={creatorOptions}
            value={filters.created_by}
            label="Created By"
            onChange={(e) => onFilterChange('created_by', e.target.value)}
            placeholder="All creators"
            showIcon={false}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date From</Form.Label>
            <Form.Control
              type="date"
              value={filters.date_from}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              style={{ height: 38 }}
            />
          </div>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date To</Form.Label>
            <Form.Control
              type="date"
              value={filters.date_to}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              style={{ height: 38 }}
            />
          </div>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={onCreateRequisition}
              className="d-inline-flex align-items-center gap-1"
              style={{
 height: 38,
whiteSpace: 'nowrap' 
}}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              {createLabel}
            </AppButton>
          )}
          <AppButton
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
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

export default RequisitionFilters
