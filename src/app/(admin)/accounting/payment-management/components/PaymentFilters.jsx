'use client'

import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { PAYMENT_STATUSES, PAYMENT_TYPES } from '../utils/helper'

/**
 * Filter + scope bar for the payment register. Company drives every dependent read;
 * status/type/date narrow within the selected company. Mirrors the requisition-list
 * FilterContainer pattern.
 */
const PaymentFilters = ({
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
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Company"
            required
            name="company"
            value={company || ''}
            options={companyOptions}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select company"
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Status"
            name="status"
            value={filters.status || ''}
            options={PAYMENT_STATUSES}
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="All statuses"
            disabled={!company}
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Payment Type"
            name="payment_type"
            value={filters.payment_type || ''}
            options={PAYMENT_TYPES}
            onChange={(e) => onFilterChange('payment_type', e.target.value)}
            placeholder="All types"
            disabled={!company}
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <Form.Label>From date</Form.Label>
          <Form.Control
            type="date"
            style={{ height: 42 }}
            value={filters.date_from || ''}
            onChange={(e) => onFilterChange('date_from', e.target.value)}
            disabled={!company}
          />
        </Col>
        <Col md={3}>
          <Form.Label>To date</Form.Label>
          <Form.Control
            type="date"
            style={{ height: 42 }}
            value={filters.date_to || ''}
            onChange={(e) => onFilterChange('date_to', e.target.value)}
            disabled={!company}
          />
        </Col>
        <Col md={9} className="d-flex justify-content-end align-items-end gap-2">
          <AppButton variant="soft-secondary" icon="solar:restart-broken" onClick={onClearFilters}>
            Reset
          </AppButton>
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenModelHistory} />
          {canCreate && (
            <AppButton variant="primary" icon="solar:add-circle-broken" onClick={onCreate} disabled={!company}>
              New Payment
            </AppButton>
          )}
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default PaymentFilters
