'use client'

import React from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { guideAnchor } from '@/guidance/anchor'

const STATUS_CHOICES = [
  { value: 'PENDING', label: 'Pending Approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PAID', label: 'Paid' },
]

const OvertimeRecordFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  status = '',
  onStatusChange = () => {},
  fields = [],
  onFilterChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  activeFilterCount = 0,
  appliedFilters = [],
}) => {
  const handleRemoveFilter = (key) => {
    if (key === 'status') {
      onStatusChange('')
    } else {
      onFilterChange(key, '')
    }
  }

  // Combine standard applied filters and the status filter for badges
  const combinedAppliedFilters = React.useMemo(() => {
    const list = [...appliedFilters]
    if (status) {
      const match = STATUS_CHOICES.find(s => s.value === status)
      list.push({
        key: 'status',
        label: 'Status',
        value: match ? match.label : status,
      })
    }
    return list
  }, [appliedFilters, status])

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount + (status ? 1 : 0)}
      onClearFilters={onResetFilters}
      appliedFilters={combinedAppliedFilters}
      onRemoveFilter={handleRemoveFilter}
    >
      <Row className="align-items-end g-2">
        <Col xs={12} md={3} {...guideAnchor('overtime.record.filter.company')}>
          <CompanyFilter
            options={companies}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {fields.map((field) => (
          <Col xs={12} md={3} key={field.queryParamKey} {...guideAnchor(field.queryParamKey === 'employee_id' ? 'overtime.record.filter.employee' : 'overtime.record.filter.type')}>
            <UniversalSearchableDropdown
              label={field.label}
              options={field.options}
              fetchOptions={field.fetchOptions}
              value={field.value}
              onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
              placeholder={field.placeholder}
              showIcon={false}
              disabled={field.disabled || !company}
              valueKey={field.valueKey || 'value'}
              labelKey={field.labelKey || 'label'}
              hasMore={field.hasMore}
              nextUrl={field.nextUrl}
            />
          </Col>
        ))}

        <Col xs={12} md={3} {...guideAnchor('overtime.record.filter.status')}>
          <Form.Group>
            <Form.Label className="fs-12 text-muted mb-1">Status</Form.Label>
            <UniversalSearchableDropdown
              options={STATUS_CHOICES}
              value={status}
              onChange={(e) => {
                const val = e?.target ? e.target.value : e
                onStatusChange(val)
              }}
              placeholder="All Statuses"
              disabled={!company}
              showIcon={false}
            />
          </Form.Group>
        </Col>
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          <FilterActionButtons
            guideId="overtime.record.filters"
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Add Overtime Record"
            showReset={!!company}
            onReset={onResetFilters}
            resetDisabled={isResetDisabled && !status}
            showHistory={canAuditViewModel && !!company}
            onHistory={onOpenHistory}
            className="d-flex gap-2"
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default OvertimeRecordFilters
