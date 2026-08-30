'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import ResetButton from '@/components/ui/buttons/ResetButton'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ExportButtons from '@/components/ui/ExportButtons'

const WarehouseFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  warehouseTypeOptions = [],
  projectOptions = [],
  costCenterOptions = [],
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  canExport = false,
  preActions = null,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && k !== 'company' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  const activeOptions = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
  ]

  const filterFieldMeta = [
    { key: 'warehouse_type', label: 'Warehouse Type', options: warehouseTypeOptions },
    { key: 'project_id', label: 'Project', options: projectOptions },
    { key: 'cost_center_id', label: 'Cost Center', options: costCenterOptions },
    { key: 'is_active', label: 'Status', options: activeOptions },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, warehouseTypeOptions, projectOptions, costCenterOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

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

        {/* Warehouse Type */}
        <Col xs={12} sm={6} md={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={warehouseTypeOptions}
            value={filters.warehouse_type || ''}
            label="Warehouse Type"
            onChange={(e) => onFilterChange('warehouse_type', e.target.value)}
            placeholder="Select Type"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Project */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={projectOptions}
            value={filters.project_id || ''}
            label="Project"
            onChange={(e) => onFilterChange('project_id', e.target.value)}
            placeholder="Select Project"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Cost Center */}
        <Col xs={12} sm={6} md={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={costCenterOptions}
            value={filters.cost_center_id || ''}
            label="Cost Center"
            onChange={(e) => onFilterChange('cost_center_id', e.target.value)}
            placeholder="Select Cost Center"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={activeOptions}
            value={filters.is_active || ''}
            label="Status"
            onChange={(e) => onFilterChange('is_active', e.target.value)}
            placeholder="Select Status"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Reset Button on bottom right of filter panel with default height */}
      <div className="d-flex justify-content-end align-items-center mt-2 pt-1">
        <ResetButton
          variant="outline-secondary"
          onClick={onClearFilters}
          disabled={activeFilterCount === 0}
        />
      </div>

      {/* Action Buttons in a separate row */}
      <FilterActionButtons
        preActions={preActions}
        showReset={false}
        showHistory={canAuditViewModel}
        onHistory={onOpenHistory}
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Create Warehouse"
        createDisabled={!company}
      >
        <ExportButtons slug="warehouse" companyId={company} canExport={canExport} disabled={!company} />
      </FilterActionButtons>
    </FilterContainer>
  )
}

export default WarehouseFilters
