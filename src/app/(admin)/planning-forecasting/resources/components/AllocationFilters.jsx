import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const AllocationFilters = ({
  activeFilterCount,
  appliedFilters,
  onRemoveFilter,
  onClearFilters,
  scopeOptions,
  scope,
  setScope,
  refOptions,
  refVal,
  setRefVal,
  refLabel,
  isRefEnabled,
  utilsLoading,
  from,
  setFrom,
  to,
  setTo,
}) => {
  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={onRemoveFilter}
    >
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={4} lg className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={scopeOptions}
            value={scope}
            label="Scope"
            onChange={(e) => setScope(e.target.value)}
            placeholder="Select"
            showIcon={false}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={refOptions}
            value={refVal}
            label={refLabel}
            onChange={(e) => setRefVal(e.target.value)}
            placeholder={utilsLoading ? 'Loading...' : 'Select'}
            showIcon={false}
            disabled={utilsLoading || !isRefEnabled}
          />
        </Col>
        <Col xs={12} sm={6} md={4} lg className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-1 small fw-semibold">From</Form.Label>
            <UniversalDatePicker
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              style={{ height: 42 }}
            />
          </div>
        </Col>
        <Col xs={12} sm={6} md={4} lg className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-1 small fw-semibold">To</Form.Label>
            <UniversalDatePicker
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              style={{ height: 42 }}
            />
          </div>
        </Col>
      </Row>

      <FilterActionButtons
        className="mt-2"
        showReset={true}
        onReset={onClearFilters}
        resetDisabled={activeFilterCount === 0}
      />
    </FilterContainer>
  )
}

export default AllocationFilters
