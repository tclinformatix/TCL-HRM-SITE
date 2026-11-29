'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import CompanyFilter from '@/components/ui/CompanyFilter'

const UomConversionFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  uomOptions = [],
  uomDropdown = {},
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(
      ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
    ).length
  }, [filters])

  const filterFieldMeta = [
    { key: 'from_uom', label: 'From UOM', options: uomOptions },
    { key: 'to_uom', label: 'To UOM', options: uomOptions },
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, uomOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* From UOM */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            {...uomDropdown}
            options={uomOptions}
            value={filters.from_uom || ''}
            label="From UOM"
            onChange={(e) => onFilterChange('from_uom', e.target.value)}
            placeholder="All From UOMs"
            showIcon={false}
            disabled={!company}
            truncateLength={30}
          />
        </Col>

        {/* To UOM */}
        <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            {...uomDropdown}
            options={uomOptions}
            value={filters.to_uom || ''}
            label="To UOM"
            onChange={(e) => onFilterChange('to_uom', e.target.value)}
            placeholder="All To UOMs"
            showIcon={false}
            disabled={!company}
            truncateLength={30}
          />
        </Col>
      </Row>

      {/* Action Buttons in a separate row */}
      <Row className="mt-2">
        <Col xs={12}>
          <FilterActionButtons
            showReset
            onReset={onClearFilters}
            resetDisabled={activeFilterCount === 0}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create Conversion"
            createDisabled={!company}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default UomConversionFilters
