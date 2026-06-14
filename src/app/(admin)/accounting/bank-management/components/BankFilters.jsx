import { Button, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

/**
 * Shared filter card for the Bank Management tabs.
 * Company is required (the backend returns 400 without it). The optional `bank`
 * filter is shown only when `bankOptions` is provided (Bank Accounts tab).
 */
const BankFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  status = '',
  onStatusChange = () => {},
  bankOptions = null,
  bank = '',
  onBankChange = () => {},
  createLabel,
  onCreate,
  canCreate = false,
}) => (
  <Card className="mb-3 border">
    <CardHeader className="py-2 border-bottom">
      <div className="d-flex justify-content-between align-items-center">
        <span className="fw-medium d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
        </span>
        {canCreate && createLabel && (
          <Button variant="primary" size="sm" onClick={onCreate} disabled={!company} className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> {createLabel}
          </Button>
        )}
      </div>
    </CardHeader>
    <CardBody className="py-2">
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={bankOptions ? 6 : 8} md={bankOptions ? 5 : 8} lg={bankOptions ? 5 : 8} className="d-flex">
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

        {bankOptions && (
          <Col xs={12} sm={6} md={4} lg={4} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 d-flex flex-column"
              options={bankOptions}
              value={bank}
              label="Bank"
              onChange={(e) => onBankChange(e.target.value)}
              placeholder="All banks"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        )}

        <Col xs={12} sm={bankOptions ? 6 : 4} md={bankOptions ? 3 : 4} lg={bankOptions ? 3 : 4} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 d-flex flex-column"
            options={statusOptions}
            value={status}
            label="Status"
            onChange={(e) => onStatusChange(e.target.value)}
            placeholder="All statuses"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>
    </CardBody>
  </Card>
)

export default BankFilters
