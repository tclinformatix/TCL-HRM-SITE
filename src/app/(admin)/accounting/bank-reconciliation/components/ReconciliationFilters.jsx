import React, { useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const ReconciliationFilters = ({
  status,
  onStatusChange,
  statusOptions = [],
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
    </FilterContainer>
  )
}

export default ReconciliationFilters
