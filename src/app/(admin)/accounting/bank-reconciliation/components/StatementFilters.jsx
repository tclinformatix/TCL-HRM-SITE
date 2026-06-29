import React from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import Button from '@/components/ui/AppButton'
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
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            <Button
              variant="primary"
              size="sm"
              onClick={onCreate}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:upload-broken" className="fs-16" />
              Import Statement
            </Button>
          </Col>
        </Row>
      )}
    </FilterContainer>
  )
}

export default StatementFilters
