'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import CompanyFilter from '@/components/ui/CompanyFilter'

const BatchFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  itemOptions = [],
  itemDropdown = {},
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && k !== 'company' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  const filterFieldMeta = [{ key: 'item_id', label: 'Item', options: itemOptions }]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, itemOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={6} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={company}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>

        {/* Item */}
        <Col xs={12} sm={6} md={6} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            {...itemDropdown}
            options={itemOptions}
            value={filters.item_id || ''}
            label="Item"
            onChange={(e) => onFilterChange('item_id', e.target.value)}
            placeholder="Select Item"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Action Buttons */}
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
            createLabel="Create Batch"
            createDisabled={!company}
          />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default BatchFilters
