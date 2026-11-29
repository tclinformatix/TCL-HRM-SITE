'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useMemo, useState, useCallback } from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import RichActionDropdown from '@/components/ui/RichActionDropdown'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import { grnApi } from '../utils/grnApi'

const GrnFilters = ({
  filters = {},
  onFilterChange = () => { },
  onClearFilters = () => { },
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  statusOptions = [],
  warehouseOptions = [],
  warehouseDropdown = {},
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

  // Remote-loaded dropdowns (Purchase Order, Requisition) hold no local options array,
  // so the applied-filter chip label cannot be looked up from one. Remember the label
  // the dropdown resolved (either the one the user picked, or the one it looked up via
  // `?id=` for a value restored from the URL) and fall back to it here.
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
    { key: 'purchase_order', label: 'Purchase Order', options: [] },
    { key: 'requisition', label: 'Requisition', options: [] },
    { key: 'supplier', label: 'Supplier / Shop', options: [] },
    { key: 'challan', label: 'Challan No', options: [] },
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
        value:
          options.find((o) => String(o.value) === String(filters[key]))?.label
          ?? pickedLabels[key]
          ?? filters[key],
      }))
  }, [filters, warehouseOptions, statusOptions, pickedLabels])

  const handleRemoveFilter = (key) => setFilter(key, '', null)

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} lg={4} xl={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* Purchase Order — backend-searched; opens on the latest 10 for the company.
            `context: 'filter'` so a PO stays searchable here after it finishes
            receiving, unlike the create-modal's picker which only offers POs still
            open to receive against. */}
        <Col xs={12} sm={6} lg={4} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            key={`po-${company}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(grnApi.lookups.purchaseOrders, { company_id: company, context: 'filter' })}
            value={filters.purchase_order || ''}
            initialLabel={pickedLabels.purchase_order}
            label="Purchase Order"
            onChange={(e, picked) => setFilter('purchase_order', e.target.value, picked)}
            placeholder="Search PO"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Requisition — general-items receipts (no PO); same `context: 'filter'` reasoning
            as Purchase Order above, so a fully-received requisition stays searchable. */}
        <Col xs={12} sm={6} lg={4} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            key={`req-${company}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(grnApi.lookups.requisitions, { company_id: company, context: 'filter' })}
            value={filters.requisition || ''}
            initialLabel={pickedLabels.requisition}
            label="Requisition"
            onChange={(e, picked) => setFilter('requisition', e.target.value, picked)}
            placeholder="Search Requisition"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Supplier / shop — both kinds of seller: the PO's supplier, and the local
            shop on a line of an employee-paid purchase, which has no PO-level
            supplier to filter on at all. */}
        <Col xs={12} sm={6} lg={4} xl={2} className="d-flex">
          <UniversalSearchableDropdown
            key={`sup-${company}`}
            valueKey="id"
            labelKey="label"
            className="h-100 w-100 d-flex flex-column"
            fetchOptions={remote(grnApi.lookups.suppliers, { company_id: company, context: 'filter' })}
            value={filters.supplier || ''}
            initialLabel={pickedLabels.supplier}
            label="Supplier / Shop"
            onChange={(e, picked) => setFilter('supplier', e.target.value, picked)}
            placeholder="Search supplier or shop"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Challan — matches the receipt's own number, or any of the shop challans
            its lines were bought under. */}
        <Col xs={12} sm={6} lg={4} xl={2} className="d-flex">
          <Form.Group className="h-100 w-100 d-flex flex-column">
            <Form.Label className="fs-12 text-muted mb-1">Challan No</Form.Label>
            <Form.Control
              type="text"
              className="form-control-md"
              style={{ height: 42 }}
              value={filters.challan || ''}
              onChange={(e) => onFilterChange('challan', e.target.value)}
              placeholder="Exact challan / invoice no"
              disabled={!company}
            />
          </Form.Group>
        </Col>

        {/* Warehouse */}
        <Col xs={12} sm={6} lg={4} xl={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            {...warehouseDropdown}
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
            <UniversalDatePicker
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
            <UniversalDatePicker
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
        <Col xs={12}>
          <FilterActionButtons
            showReset
            onReset={onClearFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            showCreate={false}
            createAction={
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
            }
          >
            <BulkActionsDropdown
              can={can}
              onUpload={onBulkUpload}
              onHistory={onBulkHistory}
              onSubmit={onBulkSubmit}
              selectedCount={selectedCount}
              disabled={!company}
            />
          </FilterActionButtons>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default GrnFilters
