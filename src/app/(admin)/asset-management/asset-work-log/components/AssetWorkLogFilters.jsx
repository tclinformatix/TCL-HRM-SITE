
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useMemo } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import ResetButton from '@/components/ui/buttons/ResetButton'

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
  preActions = null,
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const filterFieldMeta = [
    { key: 'asset_id', label: 'Asset', options: assetOptions },
    { key: 'project_id', label: 'Project', options: projectOptions },
    { key: 'operator_id', label: 'Operator', options: operatorOptions },
    { key: 'date_from', label: 'Date From', options: null },
    { key: 'date_to', label: 'Date To', options: null },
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
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company..."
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
            <Form.Label className="mb-1">Date From</Form.Label>
            <UniversalDatePicker
              type="date"
              value={filters.date_from || ''}
              onChange={(e) => onFilterChange('date_from', e.target.value)}
              disabled={!company}
              style={{ height: 42 }}
            />
          </div>
        </Col>

        {/* Date To picker */}
        <Col xs={6} sm={6} md={4} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-1">Date To</Form.Label>
            <UniversalDatePicker
              type="date"
              value={filters.date_to || ''}
              onChange={(e) => onFilterChange('date_to', e.target.value)}
              disabled={!company}
              style={{ height: 42 }}
            />
          </div>
        </Col>
      </Row>

      {/* Reset Button on bottom right of filter panel with default height */}
      <div className="d-flex justify-content-end align-items-center mt-2 pt-1">
        <ResetButton
          variant="outline-secondary"
          onClick={onResetFilter}
          disabled={!canResetFilter}
        />
      </div>

      <FilterActionButtons
        preActions={preActions}
        showCreate={canCreate}
        onCreate={onCreateLog}
        createLabel="Create Work Log"
        createDisabled={!company}
        showReset={false}
        showHistory={canAuditViewModel}
        onHistory={onOpenHistory}
      />
    </FilterContainer>
  )
}

export default AssetWorkLogFilters
