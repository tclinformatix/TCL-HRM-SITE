'use client'

import React, { useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const PayPeriodFilters = ({
  companies = [],
  company = '',
  onCompanyChange = () => {},
  statusOptions = [],
  status = '',
  onStatusChange = () => {},
  onResetFilters = () => {},
  isResetDisabled = false,
  canCreate = false,
  onCreateClick = () => {},
  onGenerateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
  isSelectionMode = false,
  onToggleSelectionMode = () => {},
  selectedCount = 0,
  onBulkStatusUpdateClick = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    let count = 0
    if (status) count++
    return count
  }, [status])

  return (
    <FilterContainer activeFilterCount={activeFilterCount} onClearFilters={onResetFilters}>
      <Row className="align-items-end g-2">
        <Col xs={12} sm={6} md={4} lg={3}>
          <CompanyFilter
            options={companies}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
            valueKey="id"
            labelKey={(c) => c.name || c.company_name}
          />
        </Col>

        {company && (
          <Col xs={12} sm={6} md={3} lg={2}>
            <Form.Group>
              <Form.Label className="fs-12 text-muted fw-semibold">Status</Form.Label>
              <UniversalSearchableDropdown
                options={statusOptions}
                value={status}
                onChange={(e) => onStatusChange(e.target.value)}
                placeholder="All Statuses"
                showIcon={false}
                isClearable={true}
                name="status"
              />
            </Form.Group>
          </Col>
        )}
      </Row>

      <Row className="mt-3">
        <FilterActionButtons
            showCreate={canCreate && !!company}
            onCreate={onCreateClick}
            createLabel="Create Pay Period"
            showReset={!!company}
            onReset={onResetFilters}
            resetDisabled={isResetDisabled}
            showHistory={canAuditViewModel && !!company}
            onHistory={onOpenHistory}
            className="d-flex gap-2"
            children={
              <>
                {company && (
                  <AppButton
                    variant={isSelectionMode ? 'success' : 'outline-secondary'}
                    onClick={onToggleSelectionMode}
                    className="d-inline-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:checklist-broken" className="fs-16" />
                    <span>{isSelectionMode ? 'Exit Selection Mode' : 'Selection Mode'}</span>
                  </AppButton>
                )}

                {isSelectionMode && selectedCount > 0 && (
                  <AppButton
                    variant="warning"
                    onClick={onBulkStatusUpdateClick}
                    className="d-inline-flex align-items-center gap-1 animate__animated animate__pulse">
                    <IconifyIcon icon="solar:shield-warning-broken" className="fs-16" />
                    <span>Bulk Status Update ({selectedCount})</span>
                  </AppButton>
                )}

                {canCreate && company && (
                  <AppButton
                    variant="outline-primary"
                    onClick={onGenerateClick}
                    className="d-inline-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:calendar-add-broken" className="fs-16" />
                    <span>Generate Periods</span>
                  </AppButton>
                )}
              </>
            }
          />
      </Row>
    </FilterContainer>
  )
}

export default PayPeriodFilters
