import React from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const LEVEL_OPTIONS = [
  {
 value: 'project',
label: 'Project' 
},
  {
 value: 'company',
label: 'Company' 
},
  {
 value: 'portfolio',
label: 'Portfolio' 
},
]

const PRIORITY_OPTIONS = [
  {
 value: 'low',
label: 'Low' 
},
  {
 value: 'medium',
label: 'Medium' 
},
  {
 value: 'high',
label: 'High' 
},
  {
 value: 'critical',
label: 'Critical' 
},
]

export default function RiskFilters({
  filters,
  activeFilterCount,
  appliedFilters,
  onFilterChange,
  onRemoveFilter,
  onClearFilters,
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
      onRemoveFilter={onRemoveFilter}
    >
      <Row className="g-2">
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={LEVEL_OPTIONS}
            value={filters.level || ''}
            label="Level"
            onChange={(e) => onFilterChange('level', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={threatTypeOptions}
            value={filters.risk_type || ''}
            label="Type"
            onChange={(e) => onFilterChange('risk_type', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={riskStatusOptions}
            value={filters.status || ''}
            label="Status"
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={PRIORITY_OPTIONS}
            value={filters.priority || ''}
            label="Priority"
            onChange={(e) => onFilterChange('priority', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={riskCategoryOptions}
            value={filters.category || ''}
            label="Category"
            onChange={(e) => onFilterChange('category', e.target.value)}
            placeholder="All"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg={2}>
          <UniversalSearchableDropdown
            options={employeeOptions}
            value={filters.owner || ''}
            label="Owner"
            onChange={(e) => onFilterChange('owner', e.target.value)}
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
          onClick={onClearFilters}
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
