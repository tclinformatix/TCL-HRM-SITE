import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const CashFilterSection = ({
  companyId,
  onCompanyChange,
  companyOptions,
  uiPermissions,
  onRestrictClick,
  onClearClick,
  onHistoryClick,
}) => {
  const activeFilterCount = 0

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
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
      </Row>
      <Row className="mt-2">
        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
          {uiPermissions.canCreate && (
            <AppButton
              variant="primary"
              size="sm"
              style={{ height: 38 }}
              onClick={onRestrictClick}
              className="d-inline-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:lock-keyhole-broken" className="" /> Restrict Cash
            </AppButton>
          )}
          <AppButton
            variant="outline-secondary"
            size="sm"
            style={{ height: 38 }}
            onClick={onClearClick}
            className="d-inline-flex align-items-center gap-1"
          >
            <IconifyIcon icon="solar:restart-broken" className="" /> Clear
          </AppButton>
          <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={onHistoryClick} />
        </Col>
      </Row>
    </FilterContainer>
  )
}

export default CashFilterSection
