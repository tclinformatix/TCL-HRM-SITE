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
          <Col xs={12} sm={6} md={4}>
            <UniversalSearchableDropdown
              label="Company"
              required
              options={companyOptions}
              value={company}
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company..."
              showIcon={false}
            />
          </Col>
          <Col className="d-flex justify-content-end gap-2 pb-1">
            {canCreate && (
              <button className="btn btn-primary" onClick={onCreateSubCategory}>
                Create Sub-Category
              </button>
            )}
            {canAuditViewModel && (
              <button className="btn btn-info" onClick={onOpenHistory}>
                View History
              </button>
            )}
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetSubCategoryFilters
