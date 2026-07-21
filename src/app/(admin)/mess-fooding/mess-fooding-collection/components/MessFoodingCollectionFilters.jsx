import React from 'react'
import { Col, Row, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterContainer from '@/components/ui/FilterContainer'

const MessFoodingCollectionFilters = ({
  companyOptions = [],
  company,
  onCompanyChange,
  payPeriodOptions = [],
  payPeriod,
  onPayPeriodChange,
  headerOptions = [],
  header,
  onHeaderChange,
  employeeOptions = [],
  employee,
  onEmployeeChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onResetFilter,
  canResetFilter,
  canBulkUpload,
  onBulkUpload,
  isBulkSubmitting,
  isFiltersSelected,
  headerStatus,
  canSubmitHeader,
  canFinalizeHeader,
  onSubmitHeader,
  onFinalizeHeader,
  isStatusSubmitting,
  onExport,
  canExport,
}) => {
  const activeFilterCount = React.useMemo(() => {
    let count = 0
    if (payPeriod) count++
    if (header) count++
    if (employee) count++
    if (startDate) count++
    if (endDate) count++
    return count
  }, [payPeriod, header, employee, startDate, endDate])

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
      <Row className="align-items-end g-2 mb-2">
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
        <Col md={4}>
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
      </Row>

      <Row className="align-items-end g-2">
        <Col md={4}>
          <UniversalSearchableDropdown
            label="Employee"
            options={employeeOptions}
            value={employee}
            onChange={(e) => onEmployeeChange(e.target.value)}
            placeholder="Select Employee"
            showIcon={false}
            disabled={!company}
          />
        </Col>
        <Col md={4}>
          <Row className="g-2">
            <Col xs={6}>
              <Form.Group className="d-flex flex-column h-100 justify-content-end">
                <Form.Label className="mb-1">Start Date</Form.Label>
                <Form.Control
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
                <Form.Control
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

      <Row className="mt-2">
        <Col xs={12} className="d-flex align-items-center justify-content-between pb-1">
          <div>
            {headerStatus && getStatusBadge(headerStatus)}
          </div>
          <div className="d-flex flex-wrap gap-2">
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
            {headerStatus === 'Draft' && canSubmitHeader && (
              <AppButton 
                variant="info" 
                size="sm" 
                style={{ height: 38 }}
                className="d-inline-flex align-items-center gap-1 text-nowrap text-white"
                onClick={onSubmitHeader} 
                disabled={isStatusSubmitting}
              >
                {isStatusSubmitting ? (
                  <><span className="spinner-border spinner-border-sm" role="status"></span>Submitting...</>
                ) : (
                  <><IconifyIcon icon="solar:document-add-broken" className="fs-16" /> Submit</>
                )}
              </AppButton>
            )}
            {headerStatus === 'Submitted' && canFinalizeHeader && (
              <AppButton 
                variant="success" 
                size="sm" 
                style={{ height: 38 }}
                className="d-inline-flex align-items-center gap-1 text-nowrap"
                onClick={onFinalizeHeader} 
                disabled={isStatusSubmitting}
              >
                {isStatusSubmitting ? (
                  <><span className="spinner-border spinner-border-sm" role="status"></span>Finalizing...</>
                ) : (
                  <><IconifyIcon icon="solar:check-circle-broken" className="fs-16" /> Finalize</>
                )}
              </AppButton>
            )}
            {canExport && onExport && (
              <AppButton
                variant="danger"
                size="sm"
                style={{ height: 38 }}
                className="d-inline-flex align-items-center gap-1 text-nowrap"
                onClick={onExport}
                disabled={!payPeriod}
              >
                <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" /> Export
              </AppButton>
            )}
            {canBulkUpload && (
              <AppButton
                variant="primary"
                size="sm"
                style={{ height: 38 }}
                className="d-inline-flex align-items-center gap-1 text-nowrap"
                onClick={onBulkUpload}
                disabled={!isFiltersSelected || isBulkSubmitting}
              >
                {isBulkSubmitting ? (
                  <><span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>Uploading...</>
                ) : (
                  <><IconifyIcon icon="solar:upload-minimalistic-broken" className="fs-16" /> Bulk Upload</>
                )}
              </AppButton>
            )}
          </div>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default MessFoodingCollectionFilters
