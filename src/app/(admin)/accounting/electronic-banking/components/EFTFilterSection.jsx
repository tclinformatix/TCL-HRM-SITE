import { useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const EFTFilterSection = ({
  companyId,
  onCompanyChange,
  statusFilter,
  onStatusChange,
  companyOptions,
  statusOptions,
  can,
  onGenerateClick,
  onClearClick,
  onHistoryClick,
}) => {
  const activeFilterCount = statusFilter ? 1 : 0

  const appliedFilters = useMemo(() => {
    if (!statusFilter) return []
    return [
      {
        key: 'status',
        label: 'Status',
        value: statusOptions.find((o) => String(o.value) === String(statusFilter))?.label ?? statusFilter,
      },
    ]
  }, [statusFilter, statusOptions])

  const handleRemoveFilter = () => onStatusChange('')

  return (
    <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={companyId}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>
        <Col xs={12} sm={6} md={3} className="d-flex">
          <UniversalSearchableDropdown
            label="Status"
            options={statusOptions}
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            placeholder="All Statuses"
            className="h-100 w-100 d-flex flex-column"
          />
        </Col>
      </Row>
      <FilterActionButtons
        className="mt-2"
        showCreate={can.create}
        onCreate={onGenerateClick}
        createLabel="Generate EFT File"
        createIcon="solar:plus-broken"
        showReset={true}
        onReset={onClearClick}
        resetDisabled={activeFilterCount === 0}
        showHistory={can.auditViewModel}
        onHistory={onHistoryClick}
      />
    </FilterContainer>
  )
}

export default EFTFilterSection
