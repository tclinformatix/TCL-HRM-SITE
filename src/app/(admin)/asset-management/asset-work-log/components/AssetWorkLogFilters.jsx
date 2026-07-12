import React, { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const AssetWorkLogFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  assetOptions = [],
  projectOptions = [],
  operatorOptions = [],
  filters = {},
  onFilterChange,
  onResetFilter,
  canResetFilter = false,
  canCreate = false,
  canAuditViewModel = false,
  onCreateLog,
  onOpenHistory,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const filterFieldMeta = [
    {
 key: 'asset_id',
label: 'Asset',
options: assetOptions 
},
    {
 key: 'project_id',
label: 'Project',
options: projectOptions 
},
    {
 key: 'operator_id',
label: 'Operator',
options: operatorOptions 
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
  }, [filters, assetOptions, projectOptions, operatorOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company dropdown */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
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
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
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

        {/* Project filter dropdown */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Project"
            options={projectOptions}
            value={filters.project_id}
            onChange={(e) => onFilterChange('project_id', e.target.value)}
            placeholder="Select project..."
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Operator filter dropdown */}
        <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            label="Operator"
            options={operatorOptions}
            value={filters.operator_id}
            onChange={(e) => onFilterChange('operator_id', e.target.value)}
            placeholder="Select operator..."
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Date From picker */}
        <Col xs={6} sm={6} md={4} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date From</Form.Label>
            <Form.Control
              type="date"
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
              style={{ height: 38 }}
            />
          </div>
        </Col>

        {/* Date To picker */}
        <Col xs={6} sm={6} md={4} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-2">Date To</Form.Label>
            <Form.Control
              type="date"
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
              style={{ height: 38 }}
            />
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
              onClick={onCreateLog}
              disabled={!company}
              style={{ height: 38 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Work Log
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

export default AssetWorkLogFilters
