'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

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
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  const activeOptions = [
    {
 value: 'true',
label: 'Active' 
},
    {
 value: 'false',
label: 'Inactive' 
},
  ]

  const filterFieldMeta = [
    {
 key: 'warehouse_type',
label: 'Warehouse Type',
options: warehouseTypeOptions 
},
    {
 key: 'project_id',
label: 'Project',
options: projectOptions 
},
    {
 key: 'cost_center_id',
label: 'Cost Center',
options: costCenterOptions 
},
    {
 key: 'is_active',
label: 'Status',
options: activeOptions 
},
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

      {/* Action Buttons in a separate row */}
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
whiteSpace: 'nowrap' 
}}
              disabled={!company}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Warehouse
            </Button>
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

export default WarehouseFilters
