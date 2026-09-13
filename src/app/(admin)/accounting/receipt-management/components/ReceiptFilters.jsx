'use client'

import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import CompanyFilter from '@/components/ui/CompanyFilter'
import { RECEIPT_STATUSES, RECEIPT_TYPES } from '../utils/helper'

/**
 * Filter + scope bar for the receipt register. Company drives dependent lookups;
 * status/receipt_type/dates filter the register within the selected company.
 */
const ReceiptFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  filters = {},
  onFilterChange,
  onClearFilters,
  activeFilters = [],
  activeFilterCount = 0,
  canCreate,
  onCreate,
  canAuditViewModel,
  onOpenModelHistory,
}) => {
  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={activeFilters}
      onRemoveFilter={(key) => onFilterChange(key, '')}
    >
      <Row className="g-2 align-items-end">
        <Col md={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company || ''}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company"
          />
        </Col>
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Status"
            name="status"
            value={filters.status || ''}
            options={RECEIPT_STATUSES}
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="All statuses"
            disabled={!company}
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Receipt Type"
            name="receipt_type"
            value={filters.receipt_type || ''}
            options={RECEIPT_TYPES}
            onChange={(e) => onFilterChange('receipt_type', e.target.value)}
            placeholder="All types"
            disabled={!company}
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <Form.Label>From date</Form.Label>
          <UniversalDatePicker
            type="date"
            style={{ height: 42 }}
            value={filters.date_from || ''}
            onChange={(e) => onFilterChange('date_from', e.target.value)}
            disabled={!company}
          />
        </Col>
        <Col md={3}>
          <Form.Label>To date</Form.Label>
          <UniversalDatePicker
            type="date"
            style={{ height: 42 }}
            value={filters.date_to || ''}
            onChange={(e) => onFilterChange('date_to', e.target.value)}
            disabled={!company}
          />
        </Col>
      </Row>
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showCreate={canCreate}
            onCreate={onCreate}
            createLabel="New Receipt"
            createDisabled={!company}
            showReset={true}
            onReset={onClearFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenModelHistory}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ReceiptFilters
