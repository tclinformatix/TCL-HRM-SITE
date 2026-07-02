import React, { useMemo } from 'react'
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
  const appliedFilters = useMemo(() => {
    if (!status) return []
    return [
      {
        key: 'status',
        label: 'Status',
        value: statusOptions.find((o) => String(o.value) === String(status))?.label ?? status,
      },
    ]
  }, [status, statusOptions])

  const handleRemoveFilter = () => onStatusChange('')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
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
