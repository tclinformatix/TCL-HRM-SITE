'use client'

import React from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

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
        <Col xs={12} sm={6} md={4} lg={3}>
          <CompanyFilter
            options={companies}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {fields.map((field) => (
          <Col xs={12} sm={6} md={3} lg={2} key={field.queryParamKey}>
            <UniversalSearchableDropdown
              label={field.label}
              options={field.options}
              fetchOptions={field.fetchOptions}
              value={field.value}
              onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
              placeholder={field.placeholder}
              showIcon={true}
              disabled={field.disabled || !company}
              valueKey={field.valueKey || 'value'}
              labelKey={field.labelKey || 'label'}
              icon={field.queryParamKey === 'employee_id' ? 'solar:user-broken' : 'solar:clock-square-broken'}
              hasMore={field.hasMore}
              nextUrl={field.nextUrl}
            />
          </Col>
        ))}

        <Col xs={12} sm={6} md={3} lg={2}>
          <Form.Group>
            <Form.Label className="fs-12 text-muted mb-1">Status</Form.Label>
            <Form.Select
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              disabled={!company}
              className="fs-13"
            >
              <option value="">All Statuses</option>
              {STATUS_CHOICES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </Form.Select>
          </Form.Group>
        </Col>
      </Row>

      <Row className="mt-3">
        <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 flex-wrap pb-1">
          <FilterActionButtons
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
