'use client'

import { useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import Button from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'

const SerialFilters = ({
  filters = {},
  onFilterChange = () => {},
  onClearFilters = () => {},
  companyOptions = [],
  company = '',
  onCompanyChange = () => {},
  itemOptions = [],
  statusOptions = [],
  canCreate = false,
  onCreateClick = () => {},
  canAuditViewModel = false,
  onOpenHistory = () => {},
}) => {
  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined).length
  }, [filters])

  const resolvedStatusOptions = useMemo(() => {
    return statusOptions || []
  }, [statusOptions])

  const filterFieldMeta = [
    {
 key: 'item_id',
label: 'Item',
options: itemOptions 
},
    {
 key: 'status',
label: 'Status',
options: resolvedStatusOptions 
},
  ]

  const appliedFilters = useMemo(() => {
    return filterFieldMeta
      .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
      .map(({ key, label, options }) => ({
        key,
        label,
        value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
      }))
  }, [filters, itemOptions, resolvedStatusOptions])

  const handleRemoveFilter = (key) => onFilterChange(key, '')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        {/* Company */}
        <Col xs={12} sm={6} md={4} className="d-flex">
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

        {/* Item */}
        <Col xs={12} sm={6} md={4} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={itemOptions}
            value={filters.item_id || ''}
            label="Item"
            onChange={(e) => onFilterChange('item_id', e.target.value)}
            placeholder="Select Item"
            showIcon={false}
            disabled={!company}
          />
        </Col>

        {/* Status */}
        <Col xs={12} sm={6} md={4} className="d-flex">
          <UniversalSearchableDropdown
            className="h-100 w-100 d-flex flex-column"
            options={resolvedStatusOptions}
            value={filters.status || ''}
            label="Status"
            onChange={(e) => onFilterChange('status', e.target.value)}
            placeholder="Select Status"
            showIcon={false}
            disabled={!company}
          />
        </Col>
      </Row>

      {/* Action Buttons */}
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {canCreate && (
            <Button
              variant="primary"
              size="sm"
              onClick={onCreateClick}
              className="d-inline-flex align-items-center gap-1"
              style={{
 height: 38,
whiteSpace: 'nowrap' 
}}
              disabled={!company}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Serial
            </Button>
          )}
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={onClearFilters}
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

export default SerialFilters
