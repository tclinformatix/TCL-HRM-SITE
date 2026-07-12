'use client'

import React, { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const DebitNoteFilters = ({
  company,
  companyOptions = [],
  onCompanyChange,
  grn,
  grnOptions = [],
  supplier,
  supplierOptions = [],
  reasonType,
  reasonOptions = [],
  status,
  statusOptions = [],
  handleFilterChange,
  handleResetFilters,
  activeFilterCount = 0,
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const filterFieldMeta = [
    {
 key: 'grn',
label: 'GRN',
value: grn,
options: grnOptions 
},
    {
 key: 'supplier',
label: 'Supplier',
value: supplier,
options: supplierOptions 
},
    {
 key: 'reason_type',
label: 'Reason Type',
value: reasonType,
options: reasonOptions 
},
    {
 key: 'status',
label: 'Status',
value: status,
options: statusOptions 
},
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ value }) => value !== '' && value !== null && value !== undefined)
      .map(({ key, label, value, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(value))?.label ?? value,
      }))
  }, [grn, supplier, reasonType, status, grnOptions, supplierOptions, reasonOptions, statusOptions])

  const handleRemoveFilter = (key) => handleFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={companyOptions}
            value={company}
            label="Company"
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            showIcon={false}
            required
          />
        </Col>

        {/* GRN */}
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={grnOptions}
            value={grn}
            label="GRN"
            onChange={(e) => handleFilterChange('grn', e.target.value)}
            placeholder="Select GRN"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Supplier */}
        <Col xs={12} sm={6} md={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={supplierOptions}
            value={supplier}
            label="Supplier"
            onChange={(e) => handleFilterChange('supplier', e.target.value)}
            placeholder="Select Supplier"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Reason Type */}
        <Col xs={12} sm={6} md={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={reasonOptions}
            value={reasonType}
            label="Reason Type"
            onChange={(e) => handleFilterChange('reason_type', e.target.value)}
            placeholder="Select Reason Type"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={2} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={statusOptions}
            value={status}
            label="Status"
            onChange={(e) => handleFilterChange('status', e.target.value)}
            placeholder="Select Status"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={handleResetFilters}
            style={{ height: 38 }}
            className="d-inline-flex align-items-center gap-1"
            disabled={!company}>
            <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
          </Button>
          <ModelHistoryButton show={canAuditViewModel} onClick={onOpenHistory} />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default DebitNoteFilters
