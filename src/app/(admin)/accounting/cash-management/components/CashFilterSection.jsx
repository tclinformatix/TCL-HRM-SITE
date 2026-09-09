import { Row, Col } from 'react-bootstrap'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'

const CashFilterSection = ({
  companyId,
  onCompanyChange,
  companyOptions,
  can,
  onRestrictClick,
  onClearClick,
  onHistoryClick,
}) => {
  const activeFilterCount = 0

  return (
    <FilterContainer activeFilterCount={activeFilterCount}>
      <Row className="g-2 align-items-stretch">
        <Col xs={12} sm={6} md={3} className="d-flex">
          <CompanyFilter
            options={companyOptions}
            value={companyId}
            onChange={(e) => onCompanyChange(e.target.value)}
          />
        </Col>
      </Row>
      <FilterActionButtons
        className="mt-2"
        showCreate={can.create}
        onCreate={onRestrictClick}
        createLabel="Restrict Cash"
        createIcon="solar:lock-keyhole-broken"
        showReset={true}
        onReset={onClearClick}
        resetDisabled={activeFilterCount === 0}
        showHistory={can.auditViewModel}
        onHistory={onHistoryClick}
      />
    </FilterContainer>
  )
}

export default CashFilterSection
