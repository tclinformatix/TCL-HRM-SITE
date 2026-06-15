import { Button, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

/**
 * Filter card for the GL / Financial Reporting screen.
 * Company + reporting date window + account (trial-balance root) picker.
 * Same layout language as RequisitionFilters / JournalEntryTab filters.
 */
const ReportFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  accountOptions = [],
  account = '',
  onAccountChange = () => {},
  accountsLoading = false,
  startDate = '',
  endDate = '',
  onDateChange = () => {},
  onExport,
  exporting = false,
  canExport = false,
}) => {
  return (
    <Card className="mb-3 border">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-medium d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Report Filters
          </span>
          {canExport && (
            <Button
              variant="success"
              size="sm"
              onClick={onExport}
              disabled={!company || !account || exporting}
              className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon={exporting ? 'solar:refresh-broken' : 'solar:download-broken'} className={exporting ? 'spin' : ''} />
              {exporting ? 'Preparing…' : 'Export PDF'}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardBody className="py-2">
        <Row className="g-2 align-items-stretch">
          {/* Company */}
          <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={companyOptions}
              value={company}
              label="Company"
              required
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company…"
              showIcon={false}
            />
          </Col>

          {/* Account (trial-balance root) */}
          <Col xs={12} sm={6} md={4} lg={5} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={accountOptions}
              value={account}
              label="Account"
              required
              onChange={(e) => onAccountChange(e.target.value)}
              placeholder={accountsLoading ? 'Loading accounts…' : 'Select a control account…'}
              showIcon={false}
              disabled={!company || accountsLoading}
            />
          </Col>

          {/* Date window — From must not exceed To and vice-versa */}
          {[
            ['start_date', 'Date From', startDate, { max: endDate || undefined }],
            ['end_date', 'Date To', endDate, { min: startDate || undefined }],
          ].map(([key, label, value, bounds]) => (
            <Col key={key} xs={6} sm={6} md={2} lg={2} className="d-flex">
              <div className="w-100 d-flex flex-column h-100 justify-content-end">
                <Form.Label className="mb-2">{label}</Form.Label>
                <Form.Control
                  type="date"
                  value={value}
                  min={bounds.min}
                  max={bounds.max}
                  onChange={(e) => onDateChange(key, e.target.value)}
                  disabled={!company}
                  style={{ height: 38 }}
                />
              </div>
            </Col>
          ))}
        </Row>
      </CardBody>
    </Card>
  )
}

export default ReportFilters
