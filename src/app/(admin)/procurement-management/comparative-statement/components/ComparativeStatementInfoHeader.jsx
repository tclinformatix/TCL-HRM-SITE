import { useState } from 'react'
import { Badge, Card, CardBody, Col, Modal, Row, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import ModelHistoryButton from '@/components/ModelHistoryButton'
import BackButton from '@/components/BackButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

// Small labelled field component matching the design
const Field = ({ label, children }) => (
  <div className="mb-0">
    <small className="d-block text-muted mb-1" style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
      {label}
    </small>
    <div className="fw-medium lh-sm" style={{ minHeight: '1.2rem' }}>
      {children || <span className="text-muted">—</span>}
    </div>
  </div>
)

const CodeLink = ({ href, children, title }) => {
  if (!href) {
    return <span className="font-monospace text-dark fw-semibold">{children || '—'}</span>
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none"
      title={title}
    >
      {children || '—'}
    </a>
  )
}

const getRelationId = (value) => {
  if (!value) return ''
  return typeof value === 'object' ? value.id || value.value || '' : value
}

const ComparativeStatementInfoHeader = ({
  record,
  can,
  onBack,
  onSubmit,
  onReDraft,
  onHistory,
  onExportPdf,
  exportingPdf,
}) => {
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
    rfq,
    requisition,
    po,
  } = record || {}
  const rfqId = getRelationId(rfq)
  const requisitionId = getRelationId(requisition)
  const poList = Array.isArray(po)
    ? po
    : getRelationId(po)
      ? [{ po: getRelationId(po), po_no: purchase_order_no || po_no }]
      : []
  const [showPoModal, setShowPoModal] = useState(false)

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
      <CardBody className="p-3">
        {/* ── Action bar ──────────────────────────────────────────────── */}
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <BackButton onClick={onBack} />
            <h5 className="mb-0 font-monospace fw-bold">{comparison_no || 'CS'}</h5>
            <div>{getStatusBadge(comparison_status)}</div>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            {can_submit && can.submit && (
              <AppButton variant="success" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={onSubmit}>
                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                Submit
              </AppButton>
            )}
            {can_re_draft && can.reDraft && (
              <AppButton variant="warning" size="sm" className="d-inline-flex align-items-center text-nowrap" onClick={onReDraft}>
                <IconifyIcon icon="solar:restart-broken" className="me-1" />
                Re-Draft
              </AppButton>
            )}
            {can.export && (
              <AppButton
                variant="success"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap"
                onClick={onExportPdf}
                disabled={exportingPdf}
              >
                {exportingPdf ? (
                  <Spinner size="sm" className="me-1" />
                ) : (
                  <IconifyIcon icon="solar:file-download-broken" className="me-1" />
                )}
                Export PDF
              </AppButton>
            )}
            <ModelHistoryButton
              show={can.auditView}
              size="sm"
              className="d-inline-flex align-items-center text-nowrap"
              onClick={onHistory}
            />
          </div>
        </div>

        {/* ── Info grid ───────────────────────────────────────────────── */}
        <Row className="gy-3">
          <Col xl={3} lg={4} sm={6}>
            <Field label="RFQ Number">
              <CodeLink
                href={rfqId ? `/procurement-management/request-for-quotation/${rfqId}` : ''}
                title="Click to view RFQ Details"
              >
                {rfq_no || '—'}
              </CodeLink>
            </Field>
          </Col>
          <Col xl={3} lg={4} sm={6}>
            <Field label="Requisition Number">
              <CodeLink
                href={requisitionId ? `/requisition-management/requisition-details/${requisitionId}` : ''}
                title="Click to view Requisition Details"
              >
                {requisition_no || '—'}
              </CodeLink>
            </Field>
          </Col>
          <Col xl={3} lg={4} sm={6}>
            <small className="d-block text-muted mb-1" style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em' }}>
              NUMBER OF POs
            </small>
            <Field>
              <span className="d-inline-flex align-items-center gap-2">
                <span className="font-monospace text-dark fw-semibold">{poList.length}</span>
                <button
                  type="button"
                  className="btn btn-link text-primary p-0 border-0 shadow-none d-inline-flex align-items-center"
                  onClick={() => setShowPoModal(true)}
                  disabled={poList.length === 0}
                  title="View Purchase Orders"
                  aria-label="View Purchase Orders"
                >
                  <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                </button>
              </span>
            </Field>
          </Col>
          <Col xl={3} lg={4} sm={6}>
            <Field label="Created By">
              <span className="text-dark">
                {created_by_name || '—'} {created_by ? <span className="text-muted small font-monospace">({created_by})</span> : ''}
              </span>
            </Field>
          </Col>
          <Col xl={3} lg={4} sm={6}>
            <Field label="Created At">
              <span className="text-dark font-monospace">{fmtDate(created_at) || '—'}</span>
            </Field>
          </Col>
          <Col xl={3} lg={4} sm={6}>
            <Field label="Last Updated At">
              <span className="text-dark font-monospace">{fmtDate(last_updated_at) || '—'}</span>
            </Field>
          </Col>

          <Col xs={12}>
            <Field label="Recommendation Notes">
              <span className="text-dark" style={{ whiteSpace: 'pre-wrap' }}>
                {recommendation_notes || '—'}
              </span>
            </Field>
          </Col>
          {rejection_reason && (
            <Col xs={12}>
              <Field label="Rejection Reason">
                <span className="text-danger fw-medium">{rejection_reason}</span>
              </Field>
            </Col>
          )}
        </Row>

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
              {`Awarded  ${supplier_summary.length === 1 ? 'supplier' : 'suppliers'} Summary`}
            </small>
            <div className="d-flex flex-wrap gap-2">
              {supplier_summary.map((summary) => (
                <div
                  key={summary.supplier_id}
                  className="d-flex align-items-center bg-white border border-light-subtle rounded-pill p-1 ps-2 pe-1 shadow-sm gap-2"
                >
                  <span className="d-flex align-items-center justify-content-center bg-success-subtle text-success rounded-circle" style={{ width: '24px', height: '24px', minWidth: '24px' }}>
                    <IconifyIcon icon="solar:cup-first-bold-duotone" className="fs-14" />
                  </span>
                  <span className="fw-semibold text-dark fs-13 text-truncate" style={{ maxWidth: '180px' }} title={summary.supplier_name}>
                    {summary.supplier_name}
                  </span>
                  <Badge bg="light" text="dark" className="border font-monospace fs-10 px-2 py-1 rounded-pill">
                    {summary.total_awarded_lines} {summary.total_awarded_lines === 1 ? 'item' : 'items'}
                  </Badge>
                  {(summary.purchase_order_no || summary.po_no || summary.purchase_order) && (
                    <Badge bg="info-subtle" className="text-info border border-info-subtle font-monospace fs-10 px-2 py-1 rounded-pill">
                      PO: {summary.purchase_order_no || summary.po_no || summary.purchase_order}
                    </Badge>
                  )}
                  <Badge bg="success-subtle" className="text-success font-monospace fs-12 px-3 py-1.5 border border-success-subtle rounded-pill fw-bold">
                    {Number(summary.awarded_grand_total).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        <Modal show={showPoModal} onHide={() => setShowPoModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title className="fs-18 fw-semibold d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:bill-list-broken" className="fs-18" />
              Purchase Orders
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {poList.length > 0 ? (
              <ol className="mb-0 ps-3">
                {poList.map((item, index) => {
                  const itemPoId = item?.po || item?.id || item?.value
                  const itemPoNo = item?.po_no || item?.purchase_order_no || item?.label || `PO ${index + 1}`

                  return (
                    <li key={itemPoId || itemPoNo || index} className="mb-2 ps-1">
                      <CodeLink
                        href={itemPoId ? `/procurement-management/purchase-order/${itemPoId}` : ''}
                        title="Click to view Purchase Order Details"
                      >
                        {itemPoNo}
                      </CodeLink>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <span className="text-muted">No purchase orders found.</span>
            )}
          </Modal.Body>
        </Modal>
      </CardBody>
    </Card>
  )
}

export default ComparativeStatementInfoHeader
