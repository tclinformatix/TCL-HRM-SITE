import { Card, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const HistoryFilterCard = ({
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  searchQuery,
  setSearchQuery,
  handleResetFilters,
  loading,
}) => {
  return (
    <Card className="mb-3 border shadow-sm">
      <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
        <span className="fw-medium d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
          Filter History
        </span>
      </Card.Header>
      <Card.Body className="py-2">
        <Row className="g-2 align-items-end">
          <Col xs={12} md={3}>
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2 small fw-semibold text-muted">Start Date</Form.Label>
              <Form.Control
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{ height: 38 }}
              />
            </div>
          </Col>
          <Col xs={12} md={3}>
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2 small fw-semibold text-muted">End Date</Form.Label>
              <Form.Control
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{ height: 38 }}
              />
            </div>
          </Col>
          <Col xs={12} md={4}>
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-2 small fw-semibold text-muted">Search Filter</Form.Label>
              <Form.Control
                type="text"
                placeholder="Search by user name, action, operation, IP address..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ height: 38 }}
              />
            </div>
          </Col>
          <Col xs={12} md={2}>
            <AppButton
              variant="outline-secondary"
              className="w-100"
              style={{ height: 38 }}
              onClick={handleResetFilters}
              disabled={loading || (!startDate && !endDate && !searchQuery)}
            >
              <IconifyIcon icon="solar:restart-broken" className="me-1" />
              Reset
            </AppButton>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default HistoryFilterCard
