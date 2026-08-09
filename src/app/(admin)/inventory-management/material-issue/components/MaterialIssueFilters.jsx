'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useMemo, useState, useCallback } from 'react'
import { Col, Row, Form, Dropdown } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import { materialIssueApi } from '../utils/materialIssueApi'

const MaterialIssueFilters = ({
  filters = {},
  onFilterChange = () => { },
  onClearFilters = () => { },
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  statusOptions = [],
  canCreate = false,
  onCreateClick = () => { },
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
    { value: 'false', label: 'Active (Not Reversed)' },
  ]

  // Remote-loaded dropdowns hold no local options array, so the chip label cannot be
  // looked up from one. Remember the label chosen for each filter; for a value restored
  // from the URL we have no label yet, so the dropdown resolves it via `?id=` and reports
  // it back through onChange's payload.
  const [pickedLabels, setPickedLabels] = useState({})

  const setFilter = useCallback((key, value, payload) => {
    setPickedLabels((prev) => ({ ...prev, [key]: payload?.label || '' }))
    onFilterChange(key, value)
  }, [onFilterChange])

  /** Bind a lookup to the dropdown's (search, page) contract. */
  const remote = useCallback((fn, params) => (
    (search, page) => fn(params, search, page)
  ), [])

  const filterFieldMeta = [
    { key: 'project', label: 'Project', options: [] },
    { key: 'warehouse', label: 'Warehouse', options: [] },
    { key: 'requisition', label: 'Requisition', options: [] },
    { key: 'purchase_order', label: 'Purchase Order', options: [] },
    { key: 'grn', label: 'GRN', options: [] },
    { key: 'item', label: 'Item', options: [] },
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
        value:
          options.find((o) => String(o.value) === String(filters[key]))?.label
          ?? pickedLabels[key]
          ?? filters[key],
      }))
  }, [filters, statusOptions, pickedLabels])

  const handleRemoveFilter = (key) => setFilter(key, '', null)

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* Project — server-searched; the list is too long to preload */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            key={`proj-${company}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(materialIssueApi.lookups.projects, { company_id: company })}
            value={filters.project || ''}
            initialLabel={pickedLabels.project}
            label="Project"
            onChange={(e, picked) => setFilter('project', e.target.value, picked)}
            placeholder="Search Project"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Warehouse — narrowed by the selected project when there is one */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            key={`wh-${company}-${filters.project || ''}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(materialIssueApi.lookups.warehouses, {
              company_id: company, project: filters.project || '',
            })}
            value={filters.warehouse || ''}
            initialLabel={pickedLabels.warehouse}
            label="Warehouse"
            onChange={(e, picked) => setFilter('warehouse', e.target.value, picked)}
            placeholder="Search Warehouse"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Requisition */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            key={`req-${company}-${filters.project || ''}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(materialIssueApi.lookups.requisitions, {
              company_id: company, project: filters.project || '',
            })}
            value={filters.requisition || ''}
            initialLabel={pickedLabels.requisition}
            label="Requisition"
            onChange={(e, picked) => setFilter('requisition', e.target.value, picked)}
            placeholder="Search Requisition"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Source-document filters — answer "what came off this PO / GRN / item?" */}
      <Row className="g-2 align-items-stretch mt-1">
        {/* Purchase Order */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            key={`po-${company}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(materialIssueApi.lookups.purchaseOrders, { company_id: company })}
            value={filters.purchase_order || ''}
            initialLabel={pickedLabels.purchase_order}
            label="Purchase Order"
            onChange={(e, picked) => setFilter('purchase_order', e.target.value, picked)}
            placeholder="Search PO"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* GRN — matches issues raised against it or merely traced back to it */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            key={`grn-${company}-${filters.warehouse || ''}-${filters.purchase_order || ''}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(materialIssueApi.lookups.grns, {
              company_id: company,
              warehouse: filters.warehouse || '',
              purchase_order: filters.purchase_order || '',
            })}
            value={filters.grn || ''}
            initialLabel={pickedLabels.grn}
            label="GRN"
            onChange={(e, picked) => setFilter('grn', e.target.value, picked)}
            placeholder="Search GRN, challan or PO"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Item */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            key={`item-${company}-${filters.warehouse || ''}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(materialIssueApi.lookups.items, {
              company_id: company, warehouse: filters.warehouse || '',
            })}
            value={filters.item || ''}
            initialLabel={pickedLabels.item}
            label="Item"
            onChange={(e, picked) => setFilter('item', e.target.value, picked)}
            placeholder="Search Item"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status — a short fixed list, so no remote search needed */}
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
      </Row>

      <Row className="g-2 align-items-stretch mt-1">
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
            <Form.Label>Date From</Form.Label>
            <UniversalDatePicker
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>

        {/* Date To */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label>Date To</Form.Label>
            <UniversalDatePicker
              type="date"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
            />
          </div>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12}>
          {/* Create is a dropdown with multiple entry points (Free-form / From Requisition /
              From GRN), so it can't be expressed via FilterActionButtons' single
              showCreate/onCreate prop. It's rendered as the last child instead, keeping it
              rightmost. */}
          <FilterActionButtons
            showReset
            onReset={onClearFilters}
            resetVariant="secondary"
            resetDisabled={!company}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            showCreate={false}
          >
            <BulkActionsDropdown
              can={can}
              onUpload={onBulkUpload}
              onHistory={onBulkHistory}
              onSubmit={onBulkSubmit}
              selectedCount={selectedCount}
              disabled={!company}
            />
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
                        Add Inventory items manually from stock balances.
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
                        Pre-fill Budgeted items from an approved requisition.
                      </span>
                    </div>
                  </Dropdown.Item>
                  <Dropdown.Item
                    onClick={() => onCreateClick('from-grn')}
                    className="rounded-2 py-2 px-3 mt-1 d-flex align-items-start gap-2 text-wrap"
                    style={{ whiteSpace: 'normal' }}
                  >
                    <div className="bg-soft-primary p-1.5 rounded-2 d-flex align-items-center justify-content-center mt-0.5" style={{ width: '28px', height: '28px' }}>
                      <IconifyIcon icon="solar:box-broken" className="fs-18 text-primary" />
                    </div>
                    <div className="d-flex flex-column text-start">
                      <span className="fw-semibold text-dark fs-13">From GRN</span>
                      <span className="text-muted fs-11 mt-0.5" style={{ lineHeight: '1.2' }}>
                        Issue QC-released stock from a specific receipt.
                      </span>
                    </div>
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            )}
          </FilterActionButtons>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default MaterialIssueFilters
