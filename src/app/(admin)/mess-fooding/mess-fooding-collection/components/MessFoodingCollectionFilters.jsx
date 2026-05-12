import React from 'react'
import { Button, Card, Col, Row, Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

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
  canCreate,
  onCreateRecord,
  canBulkUpload,
  onBulkUpload,
  onExport,
  isBulkSubmitting,
  isFiltersSelected,
  headerStatus,
  canSubmitHeader,
  canFinalizeHeader,
  onSubmitHeader,
  onFinalizeHeader,
  isStatusSubmitting,
  onExportPdf,
}) => {
  const getStatusBadge = (status) => {
    if (!status) return null
    let variant = 'secondary'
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
      <div className={`d-flex align-items-center bg-${variant} text-white fs-12 ms-2 px-2 py-1 rounded-pill shadow-sm animate__animated animate__fadeIn`}>
        <IconifyIcon icon={icon} className="me-1 fs-14" />
        <span className="fw-bold text-uppercase" style={{ letterSpacing: '0.5px' }}>{status}</span>
      </div>
    )
  }

  return (
    <Card className="mb-3 shadow-none border">
      <Card.Body className="py-2">
        <Row className="align-items-center g-2 mb-2">
          <Col md={4}>
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:filter-broken" className="fs-20 text-primary" />
              <span className="fw-semibold text-dark">Filters</span>
              {headerStatus && getStatusBadge(headerStatus)}
            </div>
          </Col>
          <Col md={8} className="d-flex justify-content-end gap-2">
            {headerStatus === 'Draft' && canSubmitHeader && (
              <Button 
                variant="info" 
                size="sm" 
                className="text-nowrap"
                onClick={onSubmitHeader} 
                disabled={isStatusSubmitting}
              >
                {isStatusSubmitting ? (
                  <><span className="spinner-border spinner-border-sm me-1" role="status"></span>Submitting...</>
                ) : (
                  <><IconifyIcon icon="solar:document-add-broken" className="me-1" /> Submit</>
                )}
              </Button>
            )}
            {headerStatus === 'Submitted' && canFinalizeHeader && (
              <Button 
                variant="success" 
                size="sm" 
                className="text-nowrap"
                onClick={onFinalizeHeader} 
                disabled={isStatusSubmitting}
              >
                {isStatusSubmitting ? (
                  <><span className="spinner-border spinner-border-sm me-1" role="status"></span>Finalizing...</>
                ) : (
                  <><IconifyIcon icon="solar:check-circle-broken" className="me-1" /> Finalize</>
                )}
              </Button>
            )}
            {onExport && (
              <Button variant="success" size="sm" className="text-nowrap" onClick={onExport} disabled={!isFiltersSelected}>
                <IconifyIcon icon="solar:file-download-broken" className="me-1" /> Download Template
              </Button>
            )}
            {onExportPdf && (
              <Button variant="danger" size="sm" className="text-nowrap" onClick={onExportPdf} disabled={!payPeriod}>
                <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" /> Export
              </Button>
            )}
            {canBulkUpload && (
              <Button variant="info" size="sm" className="text-nowrap" onClick={onBulkUpload} disabled={!isFiltersSelected || isBulkSubmitting}>
                {isBulkSubmitting ? (
                  <><span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>Uploading...</>
                ) : (
                  <><IconifyIcon icon="solar:upload-minimalistic-broken" className="me-1" /> Bulk Upload</>
                )}
              </Button>
            )}
            {canCreate && (
              <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateRecord} disabled={!isFiltersSelected}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add Record
              </Button>
            )}
          </Col>
        </Row>

        <hr className="my-2 opacity-10" />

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
                <Form.Group>
                  <Form.Label className="fs-12 fw-bold text-muted mb-1 text-uppercase">Start Date</Form.Label>
                  <Form.Control
                    type="date"
                    size="sm"
                    value={startDate}
                    onChange={(e) => onStartDateChange(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col xs={6}>
                <Form.Group>
                  <Form.Label className="fs-12 fw-bold text-muted mb-1 text-uppercase">End Date</Form.Label>
                  <Form.Control
                    type="date"
                    size="sm"
                    value={endDate}
                    onChange={(e) => onEndDateChange(e.target.value)}
                    min={startDate}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Col>
          <Col md={4} className="d-flex justify-content-end gap-2 pb-1">
            <Button variant="light" size="sm" onClick={onResetFilter} disabled={!canResetFilter}>
              <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
            </Button>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default MessFoodingCollectionFilters
