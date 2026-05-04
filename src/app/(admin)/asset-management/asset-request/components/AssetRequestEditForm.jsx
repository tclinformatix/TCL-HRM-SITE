import { Alert, Button, Col, Form, Row, Spinner, Card, CardBody, CardHeader } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

const AssetRequestEditForm = ({
  editForm,
  editError,
  handleEditChange,
  setIsEditing,
  handleSaveEdit,
  submitting,
  requestTypes,
  projects,
  categories,
  subCategories,
  durationTypes,
}) => {
  return (
    <Card className="shadow-sm border-0 mb-3">
      <CardHeader className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
        <h6 className="card-title mb-0 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:pen-2-broken" className="text-info" />
          Edit Asset Request
        </h6>
      </CardHeader>
      <CardBody>
        {editError && <Alert variant="danger">{editError}</Alert>}

        <Row className="g-3">
          <Col md={6}>
            <UniversalSearchableDropdown
              label="Request Type"
              required
              options={requestTypes.map((t) => ({ value: t.id, label: t.name }))}
              value={editForm.request_type}
              onChange={(e) => handleEditChange('request_type', e.target.value)}
            />
          </Col>

          {editForm.request_type === 'PROJECT' && (
            <Col md={12}>
              <UniversalSearchableDropdown
                label="Project"
                required
                options={projects.map((p) => ({ value: p.id, label: `${p.name} (${p.id})` }))}
                value={editForm.project}
                onChange={(e) => handleEditChange('project', e.target.value)}
                placeholder="Select Project..."
              />
            </Col>
          )}

          <Col md={6}>
            <UniversalSearchableDropdown
              label="Category"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              value={editForm.category}
              onChange={(e) => handleEditChange('category', e.target.value)}
              placeholder="Select Category..."
              disabled
            />
          </Col>

          <Col md={6}>
            <UniversalSearchableDropdown
              label="Sub Category"
              required
              options={subCategories.map((sc) => ({ value: sc.id, label: sc.sub_category_name }))}
              value={editForm.sub_category}
              onChange={(e) => handleEditChange('sub_category', e.target.value)}
              placeholder="Select Sub Category..."
              disabled
            />
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>
                Quantity <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control type="number" min="1" value={editForm.quantity} onChange={(e) => handleEditChange('quantity', e.target.value)} />
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>
                Required Date <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control 
                type="date" 
                value={editForm.required_date} 
                onChange={(e) => handleEditChange('required_date', e.target.value)} 
                min={new Date().toLocaleDateString('en-CA')}
              />
            </Form.Group>
          </Col>

          <Col md={6}>
            <UniversalSearchableDropdown
              label="Duration Type"
              required
              options={durationTypes.map((d) => ({ value: d.id, label: d.name }))}
              value={editForm.duration_type}
              onChange={(e) => handleEditChange('duration_type', e.target.value)}
            />
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>
                Duration Months {editForm.duration_type === 'TEMPORARY' && <span className="text-danger">*</span>}
              </Form.Label>
              <Form.Control
                type="number"
                min="1"
                value={editForm.duration_months}
                onChange={(e) => handleEditChange('duration_months', e.target.value)}
                disabled={editForm.duration_type === 'PERMANENT'}
                placeholder={editForm.duration_type === 'PERMANENT' ? 'N/A' : 'Enter months...'}
              />
            </Form.Group>
          </Col>

          <Col md={12}>
            <Form.Group>
              <Form.Label>Description <span className="text-danger">*</span></Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={editForm.description}
                onChange={(e) => handleEditChange('description', e.target.value)}
                placeholder="Tell us what you need..."
              />
            </Form.Group>
          </Col>

          <Col md={12}>
            <Form.Group>
              <Form.Label>Justification <span className="text-danger">*</span></Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={editForm.justification}
                onChange={(e) => handleEditChange('justification', e.target.value)}
                placeholder="Why is this asset necessary?"
              />
            </Form.Group>
          </Col>

          <Col xs={12} className="d-flex justify-content-end gap-2 mt-2">
            <Button variant="outline-secondary" onClick={() => setIsEditing(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveEdit} disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </Col>
        </Row>
      </CardBody>
    </Card>
  )
}

export default AssetRequestEditForm
