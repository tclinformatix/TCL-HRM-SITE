'use client'

import { useMemo } from 'react'
import { Col, Row, Form, Dropdown } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const MaterialIssueFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  projectOptions = [],
  warehouseOptions = [],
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

  const reversedOptions = [
    { value: 'true', label: 'Reversed Only' },
    { value: 'false', label: 'Active (Not Reversed)' },
  ]

  const filterFieldMeta = [
    { key: 'project', label: 'Project', options: projectOptions },
    { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
    { key: 'requisition', label: 'Requisition', options: requisitionOptions },
    { key: 'status', label: 'Status', options: statusOptions },
    { key: 'is_reversed', label: 'Reversed', options: reversedOptions },
    { key: 'date_from', label: 'Date From', options: [] },
    { key: 'date_to', label: 'Date To', options: [] },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, projectOptions, warehouseOptions, requisitionOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={3} className="d-flex">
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

        {/* Project */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={projectOptions}
            value={filters.project || ''}
            label="Project"
            onChange={(e) => onFilterChange('project', e.target.value)}
            placeholder="Select Project"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Warehouse */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={warehouseOptions}
            value={filters.warehouse || ''}
            label="Warehouse"
            onChange={(e) => onFilterChange('warehouse', e.target.value)}
            placeholder="Select Warehouse"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Requisition */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={requisitionOptions}
            value={filters.requisition || ''}
            label="Requisition"
            onChange={(e) => onFilterChange('requisition', e.target.value)}
            placeholder="Select Requisition"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <Row className="g-2 align-items-stretch mt-1">
        {/* Status */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={filters.status || ''}
            label="Status"
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="Select Status"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        

        {/* Is Reversed */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={reversedOptions}
            value={filters.is_reversed || ''}
            label="Reversed"
            onChange={(e) => onFilterChange('is_reversed', e.target.value)}
            placeholder="Select Reversed"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="fs-12 text-muted mb-1">Date From</Form.Label>
            <Form.Control
              type="date"
              className="form-control-sm"
              style={{ height: 38 }}
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="fs-12 text-muted mb-1">Date To</Form.Label>
            <Form.Control
              type="date"
              className="form-control-sm"
              style={{ height: 38 }}
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <Dropdown>
              <Dropdown.Toggle
                as={Button}
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                disabled={!company}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                Create Material Issue
              </Dropdown.Toggle>
              <Dropdown.Menu className="shadow-lg border-0 rounded-3 py-2 px-2" style={{ minWidth: '260px', marginTop: '6px' }}>
                <Dropdown.Item
                  onClick={() => onCreateClick('free-form')}
                  className="rounded-2 py-2 px-3 mb-1 d-flex align-items-start gap-2 text-wrap"
                  style={{ whiteSpace: 'normal' }}
                >
                  <div className="bg-soft-primary p-1.5 rounded-2 d-flex align-items-center justify-content-center mt-0.5" style={{ width: '28px', height: '28px' }}>
                    <IconifyIcon icon="solar:document-broken" className="fs-18 text-primary" />
                  </div>
                  <div className="d-flex flex-column text-start">
                    <span className="fw-semibold text-dark fs-13">Free-form</span>
                    <span className="text-muted fs-11 mt-0.5" style={{ lineHeight: '1.2' }}>
                      Add items manually from stock balances.
                    </span>
                  </div>
                </Dropdown.Item>
                <Dropdown.Item
                  onClick={() => onCreateClick('from-requisition')}
                  className="rounded-2 py-2 px-3 d-flex align-items-start gap-2 text-wrap"
                  style={{ whiteSpace: 'normal' }}
                >
                  <div className="bg-soft-primary p-1.5 rounded-2 d-flex align-items-center justify-content-center mt-0.5" style={{ width: '28px', height: '28px' }}>
                    <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
                  </div>
                  <div className="d-flex flex-column text-start">
                    <span className="fw-semibold text-dark fs-13">From Requisition</span>
                    <span className="text-muted fs-11 mt-0.5" style={{ lineHeight: '1.2' }}>
                      Pre-fill items from an approved requisition.
                    </span>
                  </div>
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          )}
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}>
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenHistory} />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default MaterialIssueFilters
