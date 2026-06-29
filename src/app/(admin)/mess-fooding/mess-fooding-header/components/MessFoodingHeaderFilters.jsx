import React from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/ui/FilterContainer'

const MessFoodingHeaderFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  messFoodingOptions = [],
  messFooding,
  onMessFoodingChange,
  payPeriodOptions = [],
  payPeriod,
  onPayPeriodChange,
  onResetFilter,
  canResetFilter,
  canCreate,
  onCreateRecord,
}) => {
  const activeFilterCount = React.useMemo(() => {
    let count = 0
    if (messFooding) count++
    if (payPeriod) count++
    return count
  }, [messFooding, payPeriod])

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="align-items-end g-2">
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Company"
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Mess Fooding Setup"
            options={messFoodingOptions}
            value={messFooding}
            onChange={(e) => onMessFoodingChange(e.target.value)}
            placeholder="Select Setup"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Pay Period"
            options={payPeriodOptions}
            value={payPeriod}
            onChange={(e) => onPayPeriodChange(e.target.value)}
            placeholder="Select Period"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <AppButton
            variant="outline-secondary"
            size="sm"
            onClick={onResetFilter}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!canResetFilter}
          >
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </AppButton>
          {canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={onCreateRecord}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={!company}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Header
            </AppButton>
          )}
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default MessFoodingHeaderFilters
