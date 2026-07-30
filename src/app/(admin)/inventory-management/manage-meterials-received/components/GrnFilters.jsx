'use client'

import { useMemo } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RichActionDropdown from '@/components/ui/RichActionDropdown'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'

const GrnFilters = ({
  filters = {},
  onFilterChange = () => { },
  onClearFilters = () => { },
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  statusOptions = [],
  poOptions = [],
  warehouseOptions = [],
  canCreate = false,
  onCreateClick = () => { },
  onCreateGeneralClick = () => { },
  canAuditViewModel = false,
  onOpenHistory = () => { },
  can = {},
  onBulkUpload,
  onBulkHistory,
  onBulkSubmit,
  selectedCount = 0,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const reversedOptions = [
    { value: 'true', label: 'Reversed Only' },
    { value: 'false', label: 'Not Reversed Only' },
  ]

  const filterFieldMeta = [
    { key: 'purchase_order', label: 'Purchase Order', options: poOptions },
    { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
    { key: 'status', label: 'Status', options: statusOptions },
    { key: 'is_reversed', label: 'Reversal Status', options: reversedOptions },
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
  }, [filters, poOptions, warehouseOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} lg={4} xl={3} className="d-flex">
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

        {/* Purchase Order */}
        <Col xs={12} sm={6} lg={4} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={poOptions}
            value={filters.purchase_order || ''}
            label="Purchase Order"
            onChange={(e) => onFilterChange('purchase_order', e.target.value)}
            placeholder="Select PO"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Warehouse */}
        <Col xs={12} sm={6} lg={4} xl={3} className="d-flex">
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

        {/* Status */}
        <Col xs={12} sm={6} lg={3} xl={2} className="d-flex">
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
        <Col xs={12} sm={6} lg={3} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={reversedOptions}
            value={filters.is_reversed || ''}
            label="Reversal Status"
            onChange={(e) => onFilterChange('is_reversed', e.target.value)}
            placeholder="Select Reversal Status"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From */}
        <Col xs={12} sm={6} lg={3} xl={2} className="d-flex">
          <Form.Group className="w-100">
            <Form.Label>Date From</Form.Label>
            <Form.Control
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
            />
          </Form.Group>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} lg={3} xl={2} className="d-flex">
          <Form.Group className="w-100">
            <Form.Label>Date To</Form.Label>
            <Form.Control
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
            />
          </Form.Group>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        {/* Ordered tertiary → secondary → primary, so the row reads left to right
            and ends on the action people came here for. */}
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClearFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}>
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenHistory} />
          <BulkActionsDropdown
            can={can}
            onUpload={onBulkUpload}
            onHistory={onBulkHistory}
            onSubmit={onBulkSubmit}
            selectedCount={selectedCount}
            disabled={!company}
          />
          {/* Both receipt sources behind one primary button. They were two buttons
              side by side, which read as two unrelated features and pushed the row
              off narrow screens. */}
          <RichActionDropdown
            id="grn-create-dropdown"
            label="Create Materials Received"
            icon="solar:add-circle-broken"
            variant="primary"
            disabled={!company}
            title={!company ? 'Select a company first' : undefined}
            items={[
              {
                label: 'From Purchase Order',
                subtitle: 'Receive against an approved purchase order',
                icon: 'solar:document-text-broken',
                iconVariant: 'primary',
                onClick: onCreateClick,
                visible: canCreate,
              },
              {
                label: 'General Items from Requisition',
                subtitle: 'Receive non-budget requisition items into stock',
                icon: 'solar:box-broken',
                iconVariant: 'info',
                onClick: onCreateGeneralClick,
                visible: canCreate,
              },
            ]}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default GrnFilters
