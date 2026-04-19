import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { Card, CardBody, Row, Col } from 'react-bootstrap'

function AssetSubCategoryFilters({
  companyOptions = [],
  company = '',
  onCompanyChange,
  canCreate = false,
  canAuditViewModel = false,
  onCreateSubCategory,
  onOpenHistory,
}) {
  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <Row>
          <Col>
            <UniversalSearchableDropdown
              label="Company"
              required
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange?.(e.target.value)}
              placeholder="Select company..."
              showIcon={false}
            />
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetSubCategoryFilters
