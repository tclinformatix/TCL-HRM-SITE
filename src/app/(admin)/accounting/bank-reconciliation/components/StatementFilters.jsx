import React, { useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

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

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreate}
        createLabel="Import Statement"
        createIcon="solar:upload-broken"
        showReset={false}
      />
    </FilterContainer>
  )
}

export default StatementFilters
