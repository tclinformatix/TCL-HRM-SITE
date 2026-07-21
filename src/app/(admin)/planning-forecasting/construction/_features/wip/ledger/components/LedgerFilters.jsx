import React from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const LedgerFilters = ({
  fields,
  activeFilterCount,
  appliedFilters,
  handleFilterChange,
  handleClearFilters,
}) => {
  const getField = (key) => fields.find((f) => f.queryParamKey === key)

  const projectField = getField('project_code')
  const statusField = getField('status')
  const directionField = getField('direction')
  const dateFromField = getField('date_from')
  const dateToField = getField('date_to')

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={(key) => handleFilterChange(key, '')}
      className="mb-3"
    >
      <Row className="align-items-end g-2">
        {projectField && (
          <Col xs={12} md={4}>
            <UniversalSearchableDropdown
              label={projectField.label}
              options={projectField.options}
              fetchOptions={projectField.fetchOptions}
              value={projectField.value}
              onChange={(e) => handleFilterChange(projectField.queryParamKey, e.target.value)}
              placeholder={projectField.placeholder}
              showIcon={false}
              disabled={projectField.disabled}
              valueKey="value"
              labelKey="label"
              hasMore={projectField.hasMore}
              nextUrl={projectField.nextUrl}
            />
          </Col>
        )}

        {statusField && (
          <Col xs={12} md={2}>
            <UniversalSearchableDropdown
              label={statusField.label}
              options={statusField.options}
              fetchOptions={statusField.fetchOptions}
              value={statusField.value}
              onChange={(e) => handleFilterChange(statusField.queryParamKey, e.target.value)}
              placeholder={statusField.placeholder}
              showIcon={false}
              disabled={statusField.disabled}
              valueKey="value"
              labelKey="label"
              hasMore={statusField.hasMore}
              nextUrl={statusField.nextUrl}
            />
          </Col>
        )}

        {directionField && (
          <Col xs={12} md={2}>
            <UniversalSearchableDropdown
              label={directionField.label}
              options={directionField.options}
              fetchOptions={directionField.fetchOptions}
              value={directionField.value}
              onChange={(e) => handleFilterChange(directionField.queryParamKey, e.target.value)}
              placeholder={directionField.placeholder}
              showIcon={false}
              disabled={directionField.disabled}
              valueKey="value"
              labelKey="label"
              hasMore={directionField.hasMore}
              nextUrl={directionField.nextUrl}
            />
          </Col>
        )}

        {dateFromField && (
          <Col xs={12} md={2}>
            <Form.Group>
              <Form.Label className="mb-1 small">{dateFromField.label}</Form.Label>
              <Form.Control
                type="date"
                value={dateFromField.value}
                onChange={(e) => handleFilterChange(dateFromField.queryParamKey, e.target.value)}
              />
            </Form.Group>
          </Col>
        )}

        {dateToField && (
          <Col xs={12} md={2}>
            <Form.Group>
              <Form.Label className="mb-1 small">{dateToField.label}</Form.Label>
              <Form.Control
                type="date"
                value={dateToField.value}
                onChange={(e) => handleFilterChange(dateToField.queryParamKey, e.target.value)}
              />
            </Form.Group>
          </Col>
        )}
      </Row>

      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showReset={true}
            onReset={handleClearFilters}
            resetDisabled={activeFilterCount === 0}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default LedgerFilters
