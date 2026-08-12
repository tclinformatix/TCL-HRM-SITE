'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { Col, Form, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'

/**
 * ReportFilterPanel — renders whatever filters the backend registry declares for
 * the selected report. Nothing here is report-specific, so a new report needs no
 * frontend change.
 */
const ReportFilterPanel = ({
  report,
  companyId,
  companyOptions,
  onCompanyChange,
  options = {},
  values = {},
  onChange,
}) => {
  const filters = report?.filters || []

  const optionsFor = (source) =>
    (options[source] || []).map((entry) => ({
      value: String(entry.id ?? entry.value ?? ''),
      label: entry.name || entry.label || entry.code || String(entry.id ?? ''),
    }))

  const applied = filters
    .filter((filter) => values[filter.key] !== undefined && values[filter.key] !== '' && values[filter.key] !== false)
    .map((filter) => {
      const raw = values[filter.key]
      let label = String(raw)
      if (filter.source) {
        label = optionsFor(filter.source).find((option) => option.value === String(raw))?.label || label
      } else if (filter.type === 'boolean') {
        label = 'Yes'
      }
      return { key: filter.key, label: filter.label, value: label }
    })

  const clearFilter = (key) => {
    const filter = filters.find((entry) => entry.key === key)
    onChange(key, filter?.type === 'boolean' ? false : '')
  }

  const renderFilter = (filter) => {
    if (filter.type === 'select') {
      return (
        <UniversalSearchableDropdown
          className="w-100"
          options={optionsFor(filter.source)}
          value={values[filter.key] || ''}
          label={filter.label}
          onChange={(e) => onChange(filter.key, e.target.value)}
          placeholder={filter.placeholder || 'All'}
          showIcon={false}
        />
      )
    }
    if (filter.type === 'date') {
      return (
        <Form.Group>
          <Form.Label className="fs-13 fw-semibold text-muted mb-1">{filter.label}</Form.Label>
          <UniversalDatePicker
            type="date"
            size="md"
            style={{ height: 42 }}
            value={values[filter.key] || ''}
            onChange={(e) => onChange(filter.key, e.target.value)}
          />
        </Form.Group>
      )
    }
    if (filter.type === 'boolean') {
      return (
        <Form.Check
          type="switch"
          id={`report-filter-${filter.key}`}
          className="mt-4"
          label={filter.label}
          checked={Boolean(values[filter.key])}
          onChange={(e) => onChange(filter.key, e.target.checked)}
        />
      )
    }
    return (
      <Form.Group>
        <Form.Label className="fs-13 fw-semibold text-muted mb-1">{filter.label}</Form.Label>
        <Form.Control
          type="text"
          size="sm"
          placeholder={filter.placeholder || ''}
          value={values[filter.key] || ''}
          onChange={(e) => onChange(filter.key, e.target.value)}
        />
      </Form.Group>
    )
  }

  return (
    <FilterContainer
      activeFilterCount={applied.length}
      appliedFilters={applied}
      onRemoveFilter={clearFilter}>
      <Row className="g-2 align-items-end">
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter
            className="w-100"
            options={companyOptions}
            value={companyId}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company…"
          />
        </Col>
        {filters.map((filter) => (
          <Col key={filter.key} xs={12} sm={6} md={4} lg={3}>
            {renderFilter(filter)}
          </Col>
        ))}
      </Row>
    </FilterContainer>
  )
}

export default ReportFilterPanel
