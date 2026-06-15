import React, { useMemo } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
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
}) => {
  const activeFilterCount = useMemo(() => {
    return [status, bank].filter(Boolean).length
  }, [status, bank])

  return (
    <Card className="mb-3 border">
      <CardHeader className="py-2 border-bottom">
        <div className="d-flex justify-content-between align-items-center">
          <span className="fw-medium d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
            {activeFilterCount > 0 && (
              <Badge bg="primary" pill>
                {activeFilterCount}
              </Badge>
            )}
          </span>
        </div>
      </CardHeader>
      <CardBody className="py-2">
        <Row className="g-2 align-items-stretch">
          <Col xs={12} sm={bankOptions ? 4 : 6} md={bankOptions ? 4 : 4} lg={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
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
            <Col xs={12} sm={4} md={4} lg={3} className="d-flex">
              <UniversalSearchableDropdown
                className="h-100 w-100 d-flex flex-column"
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

          <Col xs={12} sm={bankOptions ? 4 : 6} md={bankOptions ? 4 : 4} lg={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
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

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && createLabel && (
              <Button
                variant="primary"
                size="sm"
                onClick={onCreate}
                disabled={!company}
                className="d-inline-flex align-items-center gap-1"
                style={{ height: 38 }}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> {createLabel}
              </Button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default BankFilters
