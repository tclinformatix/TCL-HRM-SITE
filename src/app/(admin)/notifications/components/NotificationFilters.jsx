'use client'

import React, { useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Notifications' },
  { value: 'unread', label: 'Unread Only' },
]

const NotificationFilters = ({
  startDate = '',
  endDate = '',
  unreadOnly = false,
  onStartDateChange,
  onEndDateChange,
  onUnreadOnlyChange,
  onResetFilters,
  onRefresh,
  onMarkAllRead,
  hasUnread = false,
  loading = false,
  appliedFilters = [],
  onRemoveFilter,
}) => {
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])

  const handleStartDateChange = (val) => {
    onStartDateChange?.(val)
    if (val && endDate && val > endDate) {
      onEndDateChange?.('')
    }
  }

  return (
    <FilterContainer
      activeFilterCount={appliedFilters.length}
      appliedFilters={appliedFilters}
      onRemoveFilter={onRemoveFilter}
    >
      {/* First Line: 3 filter columns evenly taking 4 cols each (12 total) */}
      <Row className="g-2 align-items-end">
        {/* Start Date */}
        <Col xs={12} sm={6} md={4} lg={4}>
          <UniversalDatePicker
            label="Start Date"
            value={startDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
            max={today}
          />
        </Col>

        {/* End Date */}
        <Col xs={12} sm={6} md={4} lg={4}>
          <UniversalDatePicker
            label="End Date"
            value={endDate}
            onChange={(e) => onEndDateChange?.(e.target.value)}
            min={startDate}
            max={today}
          />
        </Col>

        {/* Status Dropdown */}
        <Col xs={12} sm={6} md={4} lg={4}>
          <UniversalSearchableDropdown
            label="Status"
            isClearable={false}
            showIcon={false}
            searchable={false}
            options={STATUS_OPTIONS}
            value={unreadOnly ? 'unread' : 'all'}
            onChange={(e) => onUnreadOnlyChange?.(e.target.value === 'unread')}
            placeholder="Select status..."
          />
        </Col>
      </Row>

      {/* Second Line: Standard Filter Action Buttons Row */}
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showReset={appliedFilters.length > 0}
            onReset={onResetFilters}
            resetLabel="Reset"
          >
            <AppButton
              variant="outline-primary"
              onClick={onRefresh}
              disabled={loading}
              icon="solar:restart-broken"
            >
              Refresh
            </AppButton>
            {hasUnread && (
              <AppButton
                variant="primary"
                onClick={onMarkAllRead}
                icon="solar:check-read-broken"
              >
                Mark All Read
              </AppButton>
            )}
          </FilterActionButtons>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default NotificationFilters
