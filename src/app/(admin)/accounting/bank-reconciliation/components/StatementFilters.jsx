import React from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/FilterContainer'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const StatementFilters = ({
  status,
  onStatusChange,
  statusOptions = [],
  onCreate,
  canCreate = false,
  activeFilterCount = 0,
}) => {
  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="g-2 align-items-end">
        <Col md={3}>
          <div className="small text-muted mb-1">Status</div>
          <UniversalSearchableDropdown
            options={statusOptions}
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            placeholder="All Statuses"
            showIcon={false}
            compact
          />
        </Col>
      </Row>

      {canCreate && (
        <Row className="mt-2">
          <Col>
            <Button variant="primary" size="sm" onClick={onCreate}>
              <IconifyIcon icon="solar:upload-broken" className="me-1" />
              Import Statement
            </Button>
          </Col>
        </Row>
      )}
    </FilterContainer>
  )
}

export default StatementFilters
