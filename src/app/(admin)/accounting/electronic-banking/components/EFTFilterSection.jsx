import { useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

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
          <UniversalSearchableDropdown
            label="Company"
            options={companyOptions}
            value={companyId}
            onChange={(e) => onCompanyChange(e.target.value)}
            placeholder="Select Company"
            className="h-100 w-100 d-flex flex-column"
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
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {can.create && (
            <AppButton
              variant="primary"
              size="sm"
              style={{ height: 38 }}
              onClick={onGenerateClick}
              className="d-inline-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:plus-broken" /> Generate EFT File
            </AppButton>
          )}
          <AppButton
            variant="outline-secondary"
            size="sm"
            style={{ height: 38 }}
            onClick={onClearClick}
            className="d-inline-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:restart-broken" /> Clear
          </AppButton>
          <ModelHistoryButton show={can.auditViewModel} onClick={onHistoryClick} />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default EFTFilterSection
