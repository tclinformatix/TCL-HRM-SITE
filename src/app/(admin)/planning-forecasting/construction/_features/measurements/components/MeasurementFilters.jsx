import React from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const MeasurementFilters = ({
  fields,
  filterKeys = [],
  activeFilterCount,
  appliedFilters,
  handleFilterChange,
  handleClearFilters,
  showCreate = false,
  onCreate,
  createDisabled = false,
  showHistory = false,
  onHistory,
}) => {
  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => handleFilterChange(key, '')}
    >
      <Row className="align-items-end g-2">
        {fields
          .filter((f) => filterKeys.includes(f.queryParamKey))
          .map((field) => (
            <Col xs={12} md={3} key={field.queryParamKey}>
              <UniversalSearchableDropdown
                label={field.label}
                options={field.options}
                fetchOptions={field.fetchOptions}
                value={field.value}
                onChange={(e) => handleFilterChange(field.queryParamKey, e.target.value)}
                placeholder={field.placeholder}
                showIcon={false}
                disabled={field.disabled}
                valueKey="value"
                labelKey="label"
                hasMore={field.hasMore}
                nextUrl={field.nextUrl}
              />
            </Col>
          ))}
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={showCreate}
            onCreate={onCreate}
            createLabel="Record Measurement"
            createDisabled={createDisabled}
            showReset={true}
            onReset={handleClearFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={showHistory}
            onHistory={onHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default MeasurementFilters
