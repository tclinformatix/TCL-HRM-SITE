'use client'

import React from 'react'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import { Card, Form, Row, Col } from 'react-bootstrap'
import ResetButton from '@/components/ui/buttons/ResetButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableSearch from '@/components/table/TableSearch'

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
  return (
    <Card className="mb-3 shadow-none border rounded-3 bg-body-tertiary">
      <Card.Header className="py-2.5 bg-transparent border-bottom-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span className="fw-semibold text-body fs-13 d-flex align-items-center gap-1.5">
          <IconifyIcon icon="solar:filter-outline" className="fs-16 text-secondary" />
          Filter Audit History
        </span>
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
                compact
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
                compact
              />
            </div>
          </Col>

          <Col xs={12} md={4}>
            <div className="w-100 d-flex flex-column h-100 justify-content-end">
              <Form.Label className="mb-1.5 small fw-semibold text-muted">Search Query</Form.Label>
              <TableSearch
                placeholder="Search user, summary, IP address, values..."
                value={searchQuery}
                onChange={setSearchQuery}
                width="100%"
                style={{ height: 38 }}
              />
            </div>
          </Col>

          <Col xs={12} md={2}>
            <ResetButton
              className="w-100"
              size="md"
              style={{ height: 38 }}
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
