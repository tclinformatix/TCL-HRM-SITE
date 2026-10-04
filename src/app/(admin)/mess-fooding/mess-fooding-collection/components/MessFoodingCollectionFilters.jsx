'use client'

import React from 'react'
import { Col, Row } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import AppButton from '@/components/ui/AppButton'
import ExportDropdown from '@/components/ui/ExportDropdown'

const MessFoodingCollectionFilters = ({
  companyOptions = [],
  company = '',
  onCompanyChange,
  fields = [],
  startDate = '',
  endDate = '',
  minDate = '',
  maxDate = '',
  onFilterChange,
  onResetFilters,
  activeFilterCount = 0,
  appliedFilters = [],
  canCreate = false,
  canBulkUpload = false,
  canExport = false,
  canSubmit = false,
  canFinalize = false,
  onSubmit,
  onFinalize,
  submittingAction = '',
  onCreateClick,
  onOpenHistory,
  onBulkUploadClick,
  onExportPdfClick,
  onExport,
  onSummaryClick,
  exportingPdf = false,
  exportFormat = null,
}) => {
  const fieldsArray = Array.isArray(fields) ? fields : []

  return (
    <FilterContainer
      activeFilterCount={activeFilterCount}
      appliedFilters={appliedFilters}
      onClearFilter={onFilterChange}
    >
      <Row className="align-items-end g-2">
        {/* 1. Mandatory Company Filter */}
        <Col xs={12} xl={3} lg={3} md={6}>
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
          />
        </Col>

        {/* 2. Dynamic Cascading Dropdown Fields (Pay Period, Mess Fooding Header, Location, Employee) */}
        {fieldsArray.map((field) => (
          <Col xs={12} xl={3} lg={3} md={6} key={field.queryParamKey || field.label}>
            <UniversalSearchableDropdown
              label={field.label}
              options={field.options || []}
              fetchOptions={field.fetchOptions}
              value={field.value || ''}
              onChange={(e, payload) => {
                const val = e?.target?.value !== undefined ? e.target.value : e
                if (field.queryParamKey === 'pay_period_id' && !val) return
                onFilterChange(field.queryParamKey, val, payload)
              }}
              placeholder={field.placeholder || (field.queryParamKey === 'pay_period_id' ? 'Select Pay Period' : `All ${field.label}`)}
              showIcon={false}
              disabled={field.disabled || !company}
              valueKey="value"
              labelKey="label"
              hasMore={field.hasMore}
              nextUrl={field.nextUrl}
              isClearable={field.queryParamKey !== 'pay_period_id'}
            />
          </Col>
        ))}

        {/* 3. Date Range Filters */}
        <Col xs={12} xl={3} lg={3} md={6}>
          <UniversalDatePicker
            label="Start Date"
            value={startDate}
            min={minDate}
            max={endDate || maxDate}
            onChange={(e) => onFilterChange('start_date', e.target.value)}
            disabled={!company}
          />
        </Col>

        <Col xs={12} xl={3} lg={3} md={6}>
          <UniversalDatePicker
            label="End Date"
            value={endDate}
            min={startDate || minDate}
            max={maxDate}
            onChange={(e) => onFilterChange('end_date', e.target.value)}
            disabled={!company}
          />
        </Col>
      </Row>

      <FilterActionButtons
        className="mt-2"
        showCreate={canCreate}
        onCreate={onCreateClick}
        createLabel="Add Debited Record"
        createDisabled={!company}
        showReset={true}
        onReset={onResetFilters}
        resetDisabled={activeFilterCount === 0}
        showHistory={Boolean(onOpenHistory)}
        onHistory={onOpenHistory}
      >
        {onSummaryClick && (
          <AppButton
            variant="soft-info"
            size="sm"
            pill
            icon="solar:chart-square-broken"
            onClick={onSummaryClick}
            disabled={!company}
            style={{ height: '34px' }}
          >
            Disbursement Summary
          </AppButton>
        )}
        {canBulkUpload && onBulkUploadClick && (
          <AppButton
            variant="soft-primary"
            size="sm"
            pill
            icon="solar:upload-track-broken"
            onClick={onBulkUploadClick}
            disabled={!company}
            style={{ height: '34px' }}
          >
            Bulk Upload
          </AppButton>
        )}
        {canExport && (
          <ExportDropdown
            onExport={onExport || ((fmt) => {
              if (fmt === 'pdf' && onExportPdfClick) onExportPdfClick()
            })}
            can={{ export: true, excel_export: false }}
            exportFormat={exportFormat || (exportingPdf ? 'pdf' : null)}
            disabled={!company || Boolean(exportFormat || exportingPdf)}
            variant="soft-secondary"
            size="sm"
            pill
          />
        )}
        {canSubmit && onSubmit && (
          <AppButton
            variant="success"
            size="sm"
            pill
            icon="solar:check-circle-broken"
            onClick={onSubmit}
            disabled={!company || Boolean(submittingAction)}
            loading={submittingAction === 'submit'}
            style={{ height: '34px' }}
          >
            Submit
          </AppButton>
        )}
        {canFinalize && onFinalize && (
          <AppButton
            variant="success"
            size="sm"
            pill
            icon="solar:shield-check-bold-duotone"
            onClick={onFinalize}
            disabled={!company || Boolean(submittingAction)}
            loading={submittingAction === 'finalize'}
            style={{ height: '34px' }}
          >
            Finalize
          </AppButton>
        )}
      </FilterActionButtons>
    </FilterContainer>
  )
}

export default MessFoodingCollectionFilters
