
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { Card, Form, Row, Col, ButtonGroup, Button } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import ResetButton from '@/components/ui/buttons/ResetButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const HistoryFilterCard = ({
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  searchQuery,
  setSearchQuery,
  actionFilter,
  setActionFilter,
  handleResetFilters,
  loading,
}) => {
  const ACTION_TYPES = [
    {
      key: 'ALL',
      label: 'All Actions',
      icon: 'solar:layers-bold',
      variant: 'outline-secondary' 
    },
    {
      key: 'CREATE',
      label: 'Created',
      icon: 'solar:add-circle-bold',
      variant: 'outline-success' 
    },
    {
      key: 'UPDATE',
      label: 'Updated',
      icon: 'solar:pen-2-bold',
      variant: 'outline-primary' 
    },
    {
      key: 'DELETE',
      label: 'Deleted',
      icon: 'solar:trash-bin-minimalistic-bold',
      variant: 'outline-danger' 
    },
  ]

  return (
    <Card className="mb-3 shadow-sm rounded-3 history-filter-card">
      <Card.Header className="py-2.5 bg-transparent border-bottom-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span className="fw-semibold text-body d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:filter-broken" className="fs-18 text-primary" />
          Filter History Audit
        </span>
        {/* Quick Action Filter Chips */}
        <ButtonGroup size="sm">
          {ACTION_TYPES.map((type) => {
            const isActive = actionFilter === type.key
            return (
              <Button
                key={type.key}
                variant={isActive ? type.key === 'ALL' ? 'secondary' : type.key === 'CREATE' ? 'success' : type.key === 'UPDATE' ? 'primary' : 'danger' : type.variant}
                className="d-flex align-items-center gap-1 px-2 py-1 fs-12 fw-medium"
                onClick={() => setActionFilter(type.key)}>
                <IconifyIcon icon={type.icon} className="fs-14" />
                {type.label}
              </Button>
            )
          })}
        </ButtonGroup>
      </Card.Header>

      <Card.Body className="pt-1 pb-3">
        <Row className="g-2 align-items-end">
          <Col xs={12} md={3}>
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-1.5 small fw-semibold text-muted">Start Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="form-control-sm border-light-subtle shadow-none"
                style={{ height: 36 }}
              />
            </div>
          </Col>

          <Col xs={12} md={3}>
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-1.5 small fw-semibold text-muted">End Date</Form.Label>
              <UniversalDatePicker
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="form-control-sm border-light-subtle shadow-none"
                style={{ height: 36 }}
              />
            </div>
          </Col>

          <Col xs={12} md={4}>
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-1.5 small fw-semibold text-muted">Search Query</Form.Label>
              <div className="position-relative">
                <Form.Control
                  type="text"
                  placeholder="Search user, summary, IP address, values..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-control-sm border-light-subtle shadow-none pe-4"
                  style={{ height: 36 }}
                />
                {searchQuery && (
                  <IconifyIcon
                    icon="solar:close-circle-bold"
                    className="position-absolute text-muted cursor-pointer"
                    style={{
                      right: 10,
                      top: 10,
                      fontSize: '0.9rem' 
                    }}
                    onClick={() => setSearchQuery('')}
                  />
                )}
              </div>
            </div>
          </Col>

          <Col xs={12} md={2}>
            <ResetButton
              className="w-100 btn-sm"
              style={{ height: 36 }}
              onClick={handleResetFilters}
              disabled={loading || (!startDate && !endDate && !searchQuery && actionFilter === 'ALL')}
            />
          </Col>
        </Row>
      </Card.Body>
    </Card>
  )
}

export default HistoryFilterCard
