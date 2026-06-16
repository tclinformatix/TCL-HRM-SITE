import { Badge, Card, CardBody, Col, Row, Dropdown, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import ModelHistoryButton from '@/components/ModelHistoryButton'
import BackButton from '@/components/BackButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import {
  STATUS_COLORS,
  PRIORITY_COLORS,
  fmtDate,
  fmt,
} from '../../../requisition-list/utils/helper'

// ─── Small labelled field ────────────────────────────────────────────────────
const Field = ({ label, children }) => (
  <div className="mb-3">
    <small
      className="d-block text-muted mb-1"
      style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
      {label}
    </small>
    <div className="fw-medium lh-sm">{children || <span className="text-muted">—</span>}</div>
  </div>
)

// ─── Main component ──────────────────────────────────────────────────────────
const RequisitionInfoHeader = ({
  requisition,
  canEdit,
  canSubmit,
  canDelete,
  canAuditView,
  canExportPdf,
  canExportExcel,
  onExportPdf,
  onExportExcel,
  exportingPdf,
  exportingExcel,
  onEdit,
  onSubmit,
  onDelete,
  onBack,
  onHistory,
}) => {
  const {
    requisition_no,
    requisition_status,
    priority,
    project_name,
    project_short_name,
    project_code,
    cost_center_name,
    cost_center_short_name,
    from_store_name,
    from_store_code,
    from_store_type,
    to_store_name,
    to_store_code,
    to_store_type,
    description,
    remarks,
    requested_by_name,
    created_by_name,
    created_at,
    required_by_date,
    expected_delivery_date,
    submitted_by_name,
    submitted_at,
    last_updated_by_name,
    last_updated_at,
    total_amount,
    line_item_count,
    total_quantity,
    raised_for_purchase_order,
    purchase_order_no,
  } = requisition

  return (
    <Card className="border mb-3">
      <CardBody>
        {/* ── Action bar ──────────────────────────────────────────────── */}
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <BackButton onClick={onBack} />
            <span className="fw-bold fs-6">{requisition_no}</span>
            <Badge bg={STATUS_COLORS[requisition_status] ?? 'secondary'}>
              {requisition_status}
            </Badge>
            <Badge bg={PRIORITY_COLORS[priority] ?? 'secondary'} className="text-uppercase">
              {priority}
            </Badge>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            {(canExportPdf || canExportExcel) && (
              <Dropdown>
                <Dropdown.Toggle
                  variant="secondary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap arrow-none"
                  disabled={exportingPdf || exportingExcel}
                >
                  {exportingPdf || exportingExcel ? (
                    <Spinner animation="border" size="sm" className="me-1" />
                  ) : (
                    <IconifyIcon icon="solar:file-download-broken" className="me-1" />
                  )}
                  Export
                </Dropdown.Toggle>
                <Dropdown.Menu className="border shadow-sm p-1" style={{ minWidth: '160px' }}>
                  {canExportPdf && (
                    <Dropdown.Item 
                      onClick={onExportPdf} 
                      disabled={exportingPdf || exportingExcel}
                      className="d-flex align-items-center rounded-2 py-1.5 px-3 mb-1"
                    >
                      <IconifyIcon icon="solar:file-text-broken" className="text-danger fs-18 me-2" />
                      <span className="fw-medium text-dark fs-14">PDF Export</span>
                    </Dropdown.Item>
                  )}
                  {canExportExcel && (
                    <Dropdown.Item 
                      onClick={onExportExcel} 
                      disabled={exportingPdf || exportingExcel}
                      className="d-flex align-items-center rounded-2 py-1.5 px-3"
                    >
                      <IconifyIcon icon="solar:document-text-broken" className="text-success fs-18 me-2" />
                      <span className="fw-medium text-dark fs-14">Excel Export</span>
                    </Dropdown.Item>
                  )}
                </Dropdown.Menu>
              </Dropdown>
            )}
            {canEdit && (
              <AppButton variant="warning" size="sm" onClick={onEdit}>
                <IconifyIcon icon="solar:pen-2-broken" className="" />
                Edit
              </AppButton>
            )}
            {canSubmit && (
              <AppButton variant="success" size="sm" onClick={onSubmit}>
                <IconifyIcon icon="solar:check-circle-broken" className="" />
                Submit
              </AppButton>
            )}
            {canDelete && (
              <AppButton variant="danger" size="sm" onClick={onDelete}>
                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="" />
                Delete
              </AppButton>
            )}
            <ModelHistoryButton
              show={canAuditView}
              size="sm"
              onClick={onHistory}
            />
          </div>
        </div>

        {/* ── Info grid ───────────────────────────────────────────────── */}
        <Row>
          <Col md={6} lg={3}>
            <Field label="Project">
              {project_name || '—'}
              {project_short_name && (
                <small className="d-block text-muted">
                  {project_short_name}
                  {project_code && ` (${project_code})`}
                </small>
              )}
            </Field>
          </Col>
          <Col md={6} lg={3}>
            <Field label="Cost Center">
              {cost_center_name ? (
                <>
                  {cost_center_name}
                  {cost_center_short_name && (
                    <small className="d-block text-muted">{cost_center_short_name}</small>
                  )}
                </>
              ) : null}
            </Field>
          </Col>
          <Col md={6} lg={3}>
            <Field label="From Store">
              {from_store_name ? (
                <>
                  {from_store_name}
                  <small className="d-block text-muted">
                    {from_store_code}
                    {from_store_type && ` · ${from_store_type}`}
                  </small>
                </>
              ) : null}
            </Field>
          </Col>
          <Col md={6} lg={3}>
            <Field label="To Store">
              {to_store_name ? (
                <>
                  {to_store_name}
                  <small className="d-block text-muted">
                    {to_store_code}
                    {to_store_type && ` · ${to_store_type}`}
                  </small>
                </>
              ) : null}
            </Field>
          </Col>
        </Row>

        <Row>
          <Col md={6}>
            <Field label="Description">{description}</Field>
          </Col>
          <Col md={6}>
            <Field label="Remarks">{remarks}</Field>
          </Col>
        </Row>

        <Row>
          <Col md={6} lg={3}>
            <Field label="Created By">
              {created_by_name}
              <small className="d-block text-muted">{fmtDate(created_at)}</small>
            </Field>
          </Col>
          <Col md={6} lg={3}>
            <Field label="Requested By">{requested_by_name}</Field>
          </Col>
          <Col md={6} lg={3}>
            <Field label="Required By">{fmtDate(required_by_date)}</Field>
          </Col>
          <Col md={6} lg={3}>
            <Field label="Expected Delivery">{fmtDate(expected_delivery_date)}</Field>
          </Col>
        </Row>

        {(submitted_by_name || last_updated_by_name) && (
          <Row>
            {submitted_by_name && (
              <Col md={6} lg={3}>
                <Field label="Submitted By">
                  {submitted_by_name}
                  <small className="d-block text-muted">{fmtDate(submitted_at)}</small>
                </Field>
              </Col>
            )}
            {last_updated_by_name && (
              <Col md={6} lg={3}>
                <Field label="Last Updated By">
                  {last_updated_by_name}
                  <small className="d-block text-muted">{fmtDate(last_updated_at)}</small>
                </Field>
              </Col>
            )}
          </Row>
        )}

        {/* ── Financial summary ────────────────────────────────────────── */}
        <hr className="my-2" />
        <div className="d-flex flex-wrap gap-3 align-items-center">
          <div>
            <small className="text-muted me-1">Total Amount:</small>
            <span className="fw-semibold">{fmt(total_amount)}</span>
          </div>
          <div>
            <small className="text-muted me-1">Items:</small>
            <Badge bg="light" text="dark" className="border">{line_item_count ?? 0}</Badge>
          </div>
          <div>
            <small className="text-muted me-1">Total Qty:</small>
            <span>{total_quantity ?? 0}</span>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

export default RequisitionInfoHeader
