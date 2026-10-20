'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import RichActionDropdown from '@/components/ui/RichActionDropdown'

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor'
const ManualAttendanceFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange = () => { },
  fields = [],
  filters = {},
  onFilterChange = () => { },
  onResetFilters = () => { },
  activeFilterCount = 0,
  appliedFilters = [],
  canCreate = false,
  canUpdate = false,
  onCreateClick = () => { },
  selectedEmployeeLabel = '',
  onShowHistory = () => { },
  canShowHistory = false,
  canBulkUpload = false,
  onBulkUploadClick = () => { },
  onBulkHistoryClick = () => { },
}) => {

  const handleRemoveFilter = (key) => {
    // If the key is 'date', we don't clear it because it's mandatory, instead we reset to today.
    if (key === 'date') {
      onFilterChange('date', todayDhaka())
    } else {
      onFilterChange(key, '')
    }
  }

  // Ensure that company filter change clears downstream filters
  const handleCompanySelectChange = (val) => {
    onCompanyChange(val)
  }

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onRemoveFilter={handleRemoveFilter}
      onClearFilters={onResetFilters}
    >
      <Row className="align-items-end g-2">
        {/* Company Filter */}
        <Col xs={12} sm={6} md={4} lg={2} {...guideAnchor('manual-attendance.filter.company')}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => handleCompanySelectChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {company && (
          <>
            {/* Date Filter */}
            <Col xs={12} sm={6} md={3} lg={2} {...guideAnchor('manual-attendance.filter.date')}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted fw-semibold">Date</Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={filters.date || ''}
                  onChange={(e) => onFilterChange('date', e.target.value)}
                  max={todayDhaka()}
                  style={{ height: 42 }}
                />
              </Form.Group>
            </Col>

            {/* Dynamically Rendered Dropdown Filters */}
            {fields.map((field) => {
              if (field.queryParamKey === 'date') return null

              return (
                <Col xs={12} sm={6} md={3} lg={2} key={field.queryParamKey} {...guideAnchor(field.queryParamKey === 'location_id' ? 'manual-attendance.filter.location' : field.queryParamKey === 'department_id' ? 'manual-attendance.filter.department' : 'manual-attendance.filter.employee')}>
                  <Form.Group>
                    <Form.Label className="fs-12 text-muted fw-semibold">{field.label}</Form.Label>
                    <UniversalSearchableDropdown
                      options={field.options || []}
                      fetchOptions={field.fetchOptions}
                      value={field.value || ''}
                      onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
                      placeholder={`All ${field.label}${field.label.endsWith('s') ? 'es' : 's'}`}
                      showIcon={false}
                      isClearable={true}
                      name={field.queryParamKey.replace('_id', '')}
                      hasMore={field.hasMore}
                      nextUrl={field.nextUrl}
                      disabled={field.disabled}
                      initialLabel={field.queryParamKey === 'employee_id' ? selectedEmployeeLabel : undefined}
                    />
                  </Form.Group>
                </Col>
              )
            })}
          </>
        )}
      </Row>

      <Row className="mt-3">
        <Col xs={12}>
          <FilterActionButtons
            guideId="manual-attendance.filters"
            showReset={!!company}
            onReset={onResetFilters}
            showHistory={canShowHistory && !!company}
            onHistory={onShowHistory}
          >
            <span className="d-inline-flex" {...guideAnchor('manual-attendance.filters.bulk')}>
            <RichActionDropdown
              label="Bulk Actions"
              icon="solar:layers-broken"
              variant="primary"
              id="manual-attendance-bulk-actions"
              items={[
                {
                  label: 'Bulk Update',
                  guideId: 'manual-attendance.filters.bulk-update',
                  subtitle: 'Modify existing attendance records',
                  icon: 'solar:refresh-square-broken',
                  iconVariant: 'primary',
                  onClick: onCreateClick,
                  visible: canUpdate,
                  disabled: !company,
                  disabledReason: 'Please select a company first',
                },
                {
                  label: 'Bulk Upload',
                  guideId: 'manual-attendance.filters.bulk-upload',
                  subtitle: 'Download a template, check it, then import',
                  icon: 'solar:cloud-upload-broken',
                  iconVariant: 'info',
                  onClick: onBulkUploadClick,
                  visible: canBulkUpload,
                  disabled: !company,
                  disabledReason: 'Please select a company first',
                },
                {
                  label: 'Upload History',
                  subtitle: 'Past bulk uploads and their error reports',
                  icon: 'solar:history-broken',
                  iconVariant: 'secondary',
                  onClick: onBulkHistoryClick,
                  visible: canBulkUpload,
                  disabled: !company,
                  disabledReason: 'Please select a company first',
                }
              ]}
            />
          </span>
          </FilterActionButtons>
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default ManualAttendanceFilters
