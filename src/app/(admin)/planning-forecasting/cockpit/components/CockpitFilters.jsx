'use client'

import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const CockpitFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  statusFilter = '',
  onStatusFilterChange = () => {},
  viewMode = 'grid',
  onViewModeChange = () => {},
  onRefresh = () => {},
  onClearFilters = () => {},
  loading = false,
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (statusFilter) count += 1
    return count
  }, [statusFilter])

  const appliedFilters = useMemo(() => {
    const list = []
    if (statusFilter) {
      const match = statusOptions.find((o) => String(o.value) === String(statusFilter))
      list.push({
        key: 'status',
        label: 'Insight Status',
        value: match?.label || statusFilter,
      })
    }
    return list
  }, [statusFilter, statusOptions])

  const handleRemoveFilter = (key) => {
    if (key === 'status') onStatusFilterChange('')
  }

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
    >
      <Row className="g-2 align-items-stretch">
        {/* Global Company Filter Component (Non-clearable by default) */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* AI Insight Status Dropdown (From Backend Utils) */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={statusFilter}
            label="AI Insight Status"
            onChange={(e) => onStatusFilterChange(e.target.value)}
            placeholder="All Statuses"
            showIcon={false}
            isClearable={true}
            truncateLength={30}
          />
        </Col>
      </Row>

      {/* Filter Actions — the grid/list switch now lives beside the list it
          switches (see the Portfolios Overview heading), so this row carries
          only the filter verbs instead of wrapping onto a second line. */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex align-items-center justify-content-end flex-wrap gap-2">
          <FilterActionButtons
            className="d-flex align-items-center gap-2 p-0 m-0"
            showReset={true}
            onReset={onClearFilters}
            resetDisabled={activeFilterCount === 0}
            resetLabel="Reset Filters"
            resetProps={{ style: { height: 32 } }}
          >
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={onRefresh}
              style={{ height: 32 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={loading}
            >
              <IconifyIcon
                icon="solar:restart-square-linear"
                className={`fs-15 ${loading ? 'spin' : ''}`}
              />
              Refresh
            </Button>
          </FilterActionButtons>
        </Col>
      </Row>

    </FilterContainer>
  )
}

export default CockpitFilters
