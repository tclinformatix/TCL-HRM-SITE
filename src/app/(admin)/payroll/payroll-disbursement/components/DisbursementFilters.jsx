'use client'

import { Col, Row } from 'react-bootstrap'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import AppButton from '@/components/ui/AppButton'

/**
 * Company, location and pay period — the three ways a disburser narrows the queue.
 *
 * Built from the `fields` `useDependencyDropdowns` produces, exactly as the payroll run
 * filters are, so both pages cascade and sync to the URL the same way.
 */
const DisbursementFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  fields = [],
  onFilterChange,
  onResetFilters,
  activeFilterCount = 0,
  appliedFilters = [],
  onOpenHolds,
  heldCount = 0,
}) => (
  <FilterContainer
    activeFilterCount={activeFilterCount}
    appliedFilters={appliedFilters}
    onRemoveFilter={(key) => onFilterChange(key, '')}
  >
    <Row className="align-items-end g-2">
      <Col xs={12} md={4} xl={3}>
        <CompanyFilter
          options={companyOptions}
          value={company}
          onChange={(e) => onCompanyChange(e.target.value)}
          valueKey="id"
          labelKey="name"
        />
      </Col>
      {fields.map((field) => (
        <Col xs={12} md={4} xl={3} key={field.queryParamKey}>
          <UniversalSearchableDropdown
            label={field.label}
            options={field.options}
            fetchOptions={field.fetchOptions}
            value={field.value}
            onChange={(e, payload) => onFilterChange(field.queryParamKey, e.target.value, payload)}
            placeholder={field.placeholder || `All ${field.label}`}
            showIcon={false}
            disabled={field.disabled || !company}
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
          showReset
          onReset={onResetFilters}
          resetDisabled={activeFilterCount === 0}
        >
          {onOpenHolds && (
            <AppButton
              variant={heldCount > 0 ? 'outline-danger' : 'outline-primary'}
              icon="solar:hand-stars-broken"
              onClick={onOpenHolds}
              disabled={!company}
            >
              Salary Holds
              {heldCount > 0 && <span className="badge bg-danger ms-1">{heldCount}</span>}
            </AppButton>
          )}
        </FilterActionButtons>
      </Col>
    </Row>
  </FilterContainer>
)

export default DisbursementFilters
