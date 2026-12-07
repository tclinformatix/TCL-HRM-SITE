
'use client';

import { useMemo } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import {
  UniversalDatePicker,
  UniversalSearchableDropdown,
  guideAnchor,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';

//: Machine-raised vs. hand-keyed. Payroll, GRN and the data migrator flag their vouchers
//: with `is_system_generated`; anything a person typed carries nothing.
const ORIGIN_OPTIONS = [
  { value: 'system', label: 'System generated' },
  { value: 'manual', label: 'Manually entered' },
]

const VoucherFilters = ({
  company = '',
  companyOptions = [],
  onCompanyChange = () => { },
  filters = {},
  onFilterChange = () => { },
  journalOptions = [],
  statusOptions = [],
  onResetFilter = () => { },
  canResetFilter = false,
  canCreate = false,
  onCreateClick = () => { },
  canAuditViewModel = false,
  onOpenHistory = () => { },
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'search' && v).length
  }, [filters])

  const filterFieldMeta = [
    { key: 'journal_id', label: 'Voucher Type', options: journalOptions },
    { key: 'start_date', label: 'Date From', options: null },
    { key: 'end_date', label: 'Date To', options: null },
    // Multi-valued: the chip has to read back several labels, not one.
    { key: 'status', label: 'Status', options: statusOptions, multi: true },
    { key: 'is_system_generated', label: 'Origin', options: ORIGIN_OPTIONS },
  ]

  // The status filter travels as a comma-separated string so the URL, the chip and the query
  // all agree on one representation — the convention ReportFilterPanel already uses. Keeping
  // Keep status as a comma-separated string so URL params, filter chips, and API queries align via useUrlFilter.
  const selectedStatuses = useMemo(
    () => String(filters.status || '').split(',').filter(Boolean),
    [filters.status],
  )

  const appliedFilters = useMemo(() => {
    const labelFor = (options, value) =>
      options?.find((o) => String(o.value) === String(value))?.label ?? value

    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options, multi }) => ({
        key,
        label,
        value: multi
          ? String(filters[key]).split(',').filter(Boolean).map((v) => labelFor(options, v)).join(', ')
          : (options ? labelFor(options, filters[key]) : filters[key]),
      }))
  }, [filters, journalOptions, statusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <div {...guideAnchor('voucher-management.filters')}>
      <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('voucher-management.filters.company')}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company…"
          />
        </Col>
        <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={journalOptions}
            value={filters.journal_id || ''}
            label="Voucher Type"
            onChange={(e) => onFilterChange('journal_id', e.target.value)}
            placeholder="All journals"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={statusOptions}
            isMulti
            value={selectedStatuses}
            label="Status"
            // isMulti hands back an array; the URL keeps a string, so it is joined here.
            onChange={(e) => onFilterChange('status', (e?.target?.value || []).join(','))}
            placeholder="All statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col xs={12} sm={6} md={2} lg={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={ORIGIN_OPTIONS}
            value={filters.is_system_generated || ''}
            label="Origin"
            onChange={(e) => onFilterChange('is_system_generated', e.target.value)}
            placeholder="All origins"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col xs={6} sm={6} md={2} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-1">Date From</Form.Label>
            <UniversalDatePicker
              type="date"
              value={filters.start_date || ''}
              onChange={(e) => onFilterChange('start_date', e.target.value)}
              disabled={!company}
              style={{ height: 42 }}
            />
          </div>
        </Col>
        <Col xs={6} sm={6} md={2} lg={2} className="d-flex">
          <div className="w-100 d-flex flex-column h-100 justify-content-end">
            <Form.Label className="mb-1">Date To</Form.Label>
            <UniversalDatePicker
              type="date"
              value={filters.end_date || ''}
              onChange={(e) => onFilterChange('end_date', e.target.value)}
              disabled={!company}
              style={{ height: 42 }}
            />
          </div>
        </Col>

      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create Voucher"
            createDisabled={!company}
            showReset={true}
            onReset={onResetFilter}
            resetDisabled={!company || !canResetFilter}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
          />
        </Col>
      </Row>
      </FilterContainer>
    </div>
  )
}

export default VoucherFilters
