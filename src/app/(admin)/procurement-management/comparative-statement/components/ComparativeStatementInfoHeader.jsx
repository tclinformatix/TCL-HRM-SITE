import { Badge, Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import BackButton from '@/components/BackButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

// Small labelled field component matching the design
const Field = ({ label, children }) => (
  <div className="mb-3">
    <small className="d-block text-muted mb-1" style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
      {label}
    </small>
    <div className="fw-medium lh-sm" style={{ minHeight: '1.2rem' }}>
      {children || <span className="text-muted">—</span>}
    </div>
  </div>
)

const ComparativeStatementInfoHeader = ({ record, can, onBack, onSubmit, onReDraft, onHistory }) => {
  const {
    comparison_no,
    comparison_status,
    rfq_no,
    compared_quotations_count,
    awards_count,
    unawarded_count,
    created_by,
    created_by_name,
    created_at,
    last_updated_at,
    rejection_reason,
    recommendation_notes,
    can_submit,
    can_re_draft,
    supplier_summary,
    purchase_order_no,
    po_no,
    requisition_no,
  } = record || {}

  const getStatusBadge = (statusValue) => {
    const text = record?.status_display || statusValue || '—'
    let bgVariant = 'secondary'

    if (statusValue === 'SUBMITTED') bgVariant = 'info'
    else if (statusValue === 'APPROVED') bgVariant = 'success'
    else if (statusValue === 'CANCELLED' || statusValue === 'REJECTED') bgVariant = 'danger'
    else if (statusValue === 'PENDING' || statusValue === 'PENDING_APPROVAL') bgVariant = 'warning'
    else if (statusValue === 'VIEWED') bgVariant = 'info'
    else if (statusValue === 'DRAFT') bgVariant = 'secondary'

    return (
      <Badge bg={bgVariant} className="fw-semibold">
        {text}
      </Badge>
    )
  }

  const fmtDate = (dateStr) => {
    if (!dateStr) return null
    try {
      return new Date(dateStr).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch (e) {
      return dateStr
    }
  }

  return (
    <Card className="border mb-3 shadow-none">
      <CardBody className="p-4">
        {/* ── Action bar ──────────────────────────────────────────────── */}
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <BackButton onClick={onBack} />
            <h5 className="mb-0 font-monospace fw-bold">{comparison_no || 'CS'}</h5>
            <div>{getStatusBadge(comparison_status)}</div>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            {can_submit && can.submit && (
              <Button variant="success" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={onSubmit}>
                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                Submit
              </Button>
            )}
            {can_re_draft && can.reDraft && (
              <Button variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={onReDraft}>
                <IconifyIcon icon="solar:restart-broken" className="me-1" />
                Re-Draft
              </Button>
            )}
            {can.auditView && (
              <Button variant="secondary" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={onHistory}>
                <IconifyIcon icon="solar:history-broken" className="me-1" />
                History
              </Button>
            )}
          </div>
        </div>

        {/* ── Info grid ───────────────────────────────────────────────── */}
        <Row className="gy-2">
          <Col md={6} lg={4}>
            <Field label="RFQ Number">
              <span className="font-monospace text-dark fw-semibold">{rfq_no || '—'}</span>
            </Field>
          </Col>
          <Col md={6} lg={4}>
            <Field label="Requisition Number">
              <span className="font-monospace text-dark fw-semibold">{requisition_no || '—'}</span>
            </Field>
          </Col>
          <Col md={6} lg={4}>
            <Field label="PO Number">
              <span className="font-monospace text-dark fw-semibold">{purchase_order_no || po_no || 'N/A'}</span>
            </Field>
          </Col>
        </Row>

        <Row className="gy-2 mt-1">
          <Col md={6} lg={4}>
            <Field label="Created By">
              <span className="text-dark">
                {created_by_name || '—'} {created_by ? `(${created_by})` : ''}
              </span>
            </Field>
          </Col>
          <Col md={6} lg={4}>
            <Field label="Created At">
              <span className="text-dark">{fmtDate(created_at) || '—'}</span>
            </Field>
          </Col>
          <Col md={6} lg={4}>
            <Field label="Last Updated At">
              <span className="text-dark">{fmtDate(last_updated_at) || '—'}</span>
            </Field>
          </Col>
        </Row>

        {(recommendation_notes || rejection_reason) && (
          <Row className="gy-2 mt-1">
            {recommendation_notes && (
              <Col xs={12}>
                <Field label="Recommendation Notes">
                  <span className="text-dark" style={{ whiteSpace: 'pre-wrap' }}>
                    {recommendation_notes}
                  </span>
                </Field>
              </Col>
            )}
            {rejection_reason && (
              <Col xs={12}>
                <Field label="Rejection Reason">
                  <span className="text-danger fw-medium">{rejection_reason}</span>
                </Field>
              </Col>
            )}
          </Row>
        )}

        {/* ── Summary footer ────────────────────────────────────────── */}
        <hr className="my-3" />
        <div className="d-flex flex-wrap gap-4 align-items-center fs-13">
          <div>
            <span className="text-muted me-2">Compared Quotations:</span>
            <Badge bg="light" text="dark" className="border px-2.5 py-1.5 fw-semibold fs-12">
              {compared_quotations_count ?? 0}
            </Badge>
          </div>
          <div>
            <span className="text-muted me-2">Awards:</span>
            <Badge bg="success-subtle" className="text-success border border-success-subtle px-2.5 py-1.5 fw-semibold fs-12">
              {awards_count ?? 0}
            </Badge>
          </div>
          <div>
            <span className="text-muted me-2">Unawarded:</span>
            <Badge bg="warning-subtle" className="text-warning border border-warning-subtle px-2.5 py-1.5 fw-semibold fs-12">
              {unawarded_count ?? 0}
            </Badge>
          </div>
        </div>

        {supplier_summary && supplier_summary.length > 0 && (
          <div className="mt-3 pt-3 border-top">
            <small className="d-block text-muted mb-2 text-uppercase fw-bold" style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
              Award Summary by Supplier
            </small>
            <div className="d-flex flex-wrap gap-2">
              {supplier_summary.map((summary) => (
                <div key={summary.supplier_id} className="d-flex align-items-center bg-light border rounded px-2.5 py-1.5 fs-13">
                  <IconifyIcon icon="solar:cup-first-bold" className="text-success me-1.5 fs-16" />
                  <span className="fw-semibold text-dark me-1">{summary.supplier_name}</span>
                  <span className="text-muted mx-1">
                    ({summary.total_awarded_lines} {summary.total_awarded_lines === 1 ? 'item' : 'items'})
                  </span>
                  {(summary.purchase_order_no || summary.po_no || summary.purchase_order) && (
                    <Badge bg="info-subtle" className="text-info border border-info-subtle ms-2 font-monospace fs-11 px-2 py-1">
                      PO: {summary.purchase_order_no || summary.po_no || summary.purchase_order}
                    </Badge>
                  )}
                  <Badge bg="success-subtle" className="text-success ms-1.5 font-monospace fs-12 px-2 py-1 border border-success-subtle">
                    {Number(summary.awarded_grand_total).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  )
}

export default ComparativeStatementInfoHeader
