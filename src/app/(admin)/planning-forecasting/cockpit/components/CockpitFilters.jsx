'use client'

import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'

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
        {/* Company Dropdown */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
            required
            truncateLength={30}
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
            truncateLength={30}
          />
        </Col>
      </Row>

      {/* Filter Actions */}
      <Row className="mt-3 pt-1">
        <Col xs={12} className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          {/* Left: View Mode Toggle */}
          <div className="d-flex align-items-center gap-2">
            <span className="text-muted fs-12 fw-medium">View Mode:</span>
            <div className="btn-group btn-group-sm border rounded" role="group">
              <Button
                variant={viewMode === 'grid' ? 'primary' : 'light'}
                className="px-2.5"
                onClick={() => onViewModeChange('grid')}
                title="Grid View"
                style={{ height: 32 }}
              >
                <IconifyIcon icon="solar:widget-2-linear" className="fs-14 me-1" />
                Grid
              </Button>
              <Button
                variant={viewMode === 'list' ? 'primary' : 'light'}
                className="px-2.5"
                onClick={() => onViewModeChange('list')}
                title="List View"
                style={{ height: 32 }}
              >
                <IconifyIcon icon="solar:list-linear" className="fs-14 me-1" />
                List
              </Button>
            </div>
          </div>

          {/* Right: Actions (Reset & Refresh) */}
          <div className="d-flex align-items-center gap-2">
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={onClearFilters}
              style={{ height: 32 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={activeFilterCount === 0}
            >
              <IconifyIcon icon="solar:restart-broken" className="fs-15" />
              Reset Filters
            </Button>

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
          </div>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default CockpitFilters
