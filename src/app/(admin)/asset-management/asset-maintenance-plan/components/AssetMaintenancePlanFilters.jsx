import React, { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const AssetMaintenancePlanFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  assetOptions = [],
  statusOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreatePlan,
  onOpenHistory,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const activeStateOptions = [
    {
 value: 'true',
label: 'Active Only' 
},
    {
 value: 'false',
label: 'Inactive Only' 
},
  ]

  const filterFieldMeta = [
    {
 key: 'asset_id',
label: 'Asset',
options: assetOptions 
},
    {
 key: 'status',
label: 'Status',
options: statusOptions 
},
    {
 key: 'active',
label: 'Active State',
options: activeStateOptions 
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
  }, [filters, assetOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company dropdown */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Company"
            required
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company..."
            showIcon={false}
          />
        </Col>

        {/* Asset filter dropdown */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Asset"
            options={assetOptions}
            value={filters.asset_id}
            onChange={(e) => onFilterChange('asset_id', e.target.value)}
            placeholder="Select asset..."
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status filter dropdown */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Status"
            options={statusOptions}
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="Select status..."
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Active filter dropdown */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Active State</Form.Label>
            <Form.Select
              value={filters.active || ''}
              onChange={(e) => onFilterChange('active', e.target.value)}
              disabled={!company}
              style={{ height: 38 }}
            >
              <option value="">All Plans</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </Form.Select>
          </div>
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              className="d-inline-flex align-items-center gap-1"
              onClick={onCreatePlan}
              disabled={!company}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Plan
            </AppButton>
          )}

          <AppButton
            variant="outline-secondary"
            size="sm"
            className="d-inline-flex align-items-center gap-1"
            onClick={onResetFilter}
            disabled={!canResetFilter}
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

export default AssetMaintenancePlanFilters
