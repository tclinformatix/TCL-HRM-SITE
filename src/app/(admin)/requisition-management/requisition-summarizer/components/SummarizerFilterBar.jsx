import { Card, Row, Col, Spinner } from 'react-bootstrap'
import CompanyFilter from '@/components/ui/CompanyFilter'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'

/** Company and date pickers shared by the Requisition Summarizer and Daily Site Requisitions pages. */
const SummarizerFilterBar = ({ filters, aside = null }) => {
  const { companyId, date, companyOptions, loadingCompanies, setCompanyId, setDate } = filters

  return (
    <Card className="rs-card mb-3">
      <Card.Body className="p-3">
        <Row className="align-items-end g-3">
          <Col xs={12} md={5} lg={4}>
            {loadingCompanies ? (
              <div className="d-flex align-items-center gap-2 py-2">
                <Spinner animation="border" size="sm" variant="primary" />
                <small className="text-muted">Loading companies...</small>
              </div>
            ) : (
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                placeholder="Select company..."
              />
            )}
          </Col>

          <Col xs={12} md={4} lg={3}>
            <UniversalDatePicker label="Requisition Date" value={date} onChange={(e) => setDate(e.target.value)} max="9999-12-31" />
          </Col>

          {aside && (
            <Col xs={12} md="auto" className="ms-md-auto">
              {aside}
            </Col>
          )}
        </Row>
      </Card.Body>
    </Card>
  )
}

export default SummarizerFilterBar
