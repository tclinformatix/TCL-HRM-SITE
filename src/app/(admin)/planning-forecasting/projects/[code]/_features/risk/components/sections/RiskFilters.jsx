import React from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const LEVEL_OPTIONS = [
  { value: 'project', label: 'Project' },
  { value: 'company', label: 'Company' },
  { value: 'portfolio', label: 'Portfolio' },
]

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
]

export default function RiskFilters({
  activeFilters,
  activeFilterCount,
  appliedFilters,
  handleFilterChange,
  handleRemoveFilter,
  handleClearFilters,
  can,
  threatTypeOptions = [],
  riskStatusOptions = [],
  riskCategoryOptions = [],
  employeeOptions = [],
  onNewRiskClick,
  onAuditHistoryClick,
}) {
  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
    >
      <Row className="g-2">
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={LEVEL_OPTIONS}
            value={activeFilters.level || ''}
            label="Level"
            onChange={(e) => handleFilterChange('level', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={threatTypeOptions}
            value={activeFilters.risk_type || ''}
            label="Type"
            onChange={(e) => handleFilterChange('risk_type', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={riskStatusOptions}
            value={activeFilters.status || ''}
            label="Status"
            onChange={(e) => handleFilterChange('status', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={PRIORITY_OPTIONS}
            value={activeFilters.priority || ''}
            label="Priority"
            onChange={(e) => handleFilterChange('priority', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={riskCategoryOptions}
            value={activeFilters.category || ''}
            label="Category"
            onChange={(e) => handleFilterChange('category', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={employeeOptions}
            value={activeFilters.owner || ''}
            label="Owner"
            onChange={(e) => handleFilterChange('owner', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
      </Row>
      <div className="d-flex justify-content-end gap-2 mt-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={onNewRiskClick}
          >
            New Risk
          </AppButton>
        )}
        <AppButton
          variant="outline-primary"
          size="sm"
          icon="solar:restart-broken"
          onClick={handleClearFilters}
          disabled={activeFilterCount === 0}
        >
          Reset
        </AppButton>
        <ModelHistoryButton
          show={can.auditViewModel}
          onClick={onAuditHistoryClick}
        />
      </div>
    </FilterContainer>
  )
}
