
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const MessFoodingDisbursementFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  payPeriodOptions = [],
  payPeriod,
  onPayPeriodChange,
  headerOptions = [],
  header,
  onHeaderChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onResetFilter,
  canResetFilter,
  canCreate,
  onCreateRecord,
  headerStatus,
  isLocked,
}) => {
  const activeFilterCount = React.useMemo(() => {
    let count = 0
    if (payPeriod) count++
    if (header) count++
    if (startDate) count++
    if (endDate) count++
    return count
  }, [payPeriod, header, startDate, endDate])

  const getStatusBadge = (status) => {
    if (!status) return null
    let variant = 'warning'
    let icon = 'solar:info-circle-broken'
    
    if (status === 'Draft') {
      variant = 'warning'
      icon = 'solar:pen-new-square-broken'
    } else if (status === 'Submitted') {
      variant = 'info'
      icon = 'solar:document-add-broken'
    } else if (status === 'Finalized') {
      variant = 'success'
      icon = 'solar:check-circle-broken'
    }

    return (
      <div className={`d-inline-flex align-items-center bg-${variant} text-white fs-12 px-2 py-1 rounded-pill shadow-sm animate__animated animate__fadeIn`}>
        <IconifyIcon icon={icon} className="me-1 fs-14" />
        <span className="fw-bold text-uppercase" style={{ letterSpacing: '0.5px' }}>{status}</span>
      </div>
    )
  }

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="align-items-end g-2">
        <Col md={3}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
          />
        </Col>
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Pay Period"
            required
            options={payPeriodOptions}
            value={payPeriod}
            onChange={(e) => onPayPeriodChange(e.target.value)}
            placeholder="Select Pay Period"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col md={3}>
          <UniversalSearchableDropdown
            label="Mess Fooding Header"
            options={headerOptions}
            value={header}
            onChange={(e) => onHeaderChange(e.target.value)}
            placeholder="Select Header"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col md={3}>
          <Row className="g-2">
            <Col xs={6}>
              <Form.Group className="d-flex flex-column h-100 justify-content-end">
                <Form.Label className="mb-1">Start Date</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={startDate}
                  onChange={(e) => onStartDateChange(e.target.value)}
                  style={{ height: 42 }}
                />
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group className="d-flex flex-column h-100 justify-content-end">
                <Form.Label className="mb-1">End Date</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={endDate}
                  onChange={(e) => onEndDateChange(e.target.value)}
                  min={startDate}
                  style={{ height: 42 }}
                />
              </Form.Group>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex align-items-center justify-content-between pb-1 flex-wrap gap-2">
          <div>
            {headerStatus && getStatusBadge(headerStatus)}
          </div>
          <FilterActionButtons
            className="d-flex gap-2 p-0 m-0"
            showCreate={canCreate !== undefined}
            onCreate={onCreateRecord}
            createLabel="Create Disbursement"
            createDisabled={!company || isLocked}
            showReset={true}
            onReset={onResetFilter}
            resetDisabled={!canResetFilter}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default MessFoodingDisbursementFilters
