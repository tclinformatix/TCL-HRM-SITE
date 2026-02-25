import { Modal, Row, Col, Card, CardBody, CardHeader, Badge, Button } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatDate = (value) => {
    if (!value) return '—';
    return new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
    });
};

const formatAmount = (value) => {
    const num = parseFloat(value || 0);
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const STATUS_VARIANTS = {
    DRAFT:     'secondary',
    SUBMITTED: 'info',
    POSTED:    'success',
    REVERSED:  'danger',
    ARCHIVED:  'dark',
    Approved:  'success',
    Rejected:  'danger',
    Pending:   'warning',
};

const StatusBadge = ({ status }) => (
    <Badge bg={STATUS_VARIANTS[status] || 'secondary'}>{status}</Badge>
);

// ─── Info Field ───────────────────────────────────────────────────────────────
const InfoField = ({ label, value, className = '' }) => (
    <div className={`mb-2 ${className}`}>
        <small className="text-muted d-block">{label}</small>
        <strong>{value ?? '—'}</strong>
    </div>
);

// ─── Signatory Card ───────────────────────────────────────────────────────────
const SignatoryCard = ({ seq, layer }) => {
    const approver  = layer.sequence_approver_informtion || {};
    const actionBy  = layer.action_by_information || {};
    const extra     = layer.extra_informations || {};
    const hasAction = actionBy && Object.keys(actionBy).length > 0;

    return (
        <Card className="mb-2 border">
            <CardBody className="p-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2">
                        <span className="badge bg-light text-dark border">#{seq}</span>
                        <span className="fw-medium">
                            {approver.full_name || extra.original_approver_name || '—'}
                        </span>
                        <small className="text-muted">
                            ({approver.id || extra.original_approver_employee_id || '—'})
                        </small>
                    </div>
                    <StatusBadge status={layer.status} />
                </div>

                <Row className="g-2">
                    {(approver.designation_title || approver.department_name) && (
                        <Col xs={6}>
                            <small className="text-muted d-block">Designation / Department</small>
                            <small>
                                {approver.designation_title || '—'}{' '}
                                {approver.department_name ? `· ${approver.department_name}` : ''}
                            </small>
                        </Col>
                    )}
                    {extra.original_approver_company && (
                        <Col xs={6}>
                            <small className="text-muted d-block">Company</small>
                            <small>{extra.original_approver_company}</small>
                        </Col>
                    )}
                    {layer.action_at && (
                        <Col xs={6}>
                            <small className="text-muted d-block">
                                {hasAction ? 'Actioned At' : 'Assigned At'}
                            </small>
                            <small>{layer.action_at}</small>
                        </Col>
                    )}
                    {hasAction && (
                        <Col xs={6}>
                            <small className="text-muted d-block">Action By</small>
                            <small>
                                {extra.original_action_by_name || '—'}
                                {extra.original_action_by_employee_id
                                    ? ` (${extra.original_action_by_employee_id})`
                                    : ''}
                            </small>
                        </Col>
                    )}
                </Row>
            </CardBody>
        </Card>
    );
};

// ─── Main Modal ───────────────────────────────────────────────────────────────
const JournalEntryDetailsModal = ({ show, onHide, entry }) => {
    if (!entry) return null;

    const signatoryEntries = entry.signatory_details
        ? Object.entries(entry.signatory_details).sort(([a], [b]) => Number(a) - Number(b))
        : [];

    const totalApproved = signatoryEntries.filter(([, l]) => l.status === 'Approved').length;
    const approvalProgress = signatoryEntries.length
        ? Math.round((totalApproved / signatoryEntries.length) * 100)
        : 0;

    return (
        <Modal show={show} onHide={onHide} size="xl" scrollable centered>
            <Modal.Header closeButton>
                <Modal.Title className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:document-text-broken" className="fs-18" />
                    Journal Entry — {entry.doc_no || 'DRAFT'}
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
                {/* ── Entry Overview ──────────────────────────────── */}
                <Card className="mb-3">
                    <CardHeader>
                        <h6 className="mb-0 d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:notebook-broken" />
                            Entry Overview
                        </h6>
                    </CardHeader>
                    <CardBody>
                        <Row>
                            <Col md={3}>
                                <InfoField label="Document No" value={entry.doc_no || 'DRAFT'} />
                            </Col>
                            <Col md={3}>
                                <InfoField label="Status" value={<StatusBadge status={entry.status} />} />
                            </Col>
                            <Col md={3}>
                                <InfoField label="Date" value={formatDate(entry.date)} />
                            </Col>
                            <Col md={3}>
                                <InfoField label="Period" value={entry.period_name} />
                            </Col>
                        </Row>
                        <Row>
                            <Col md={3}>
                                <InfoField label="Journal" value={`${entry.journal_name || '—'} (${entry.journal_code || '—'})`} />
                            </Col>
                            <Col md={3}>
                                <InfoField label="Currency" value={entry.currency_code} />
                            </Col>
                            <Col md={3}>
                                <InfoField label="Line Count" value={entry.line_count ?? '—'} />
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* ── Financials ──────────────────────────────────── */}
                {(entry.total_debit !== undefined || entry.total_credit !== undefined) && (
                    <Row className="mb-3">
                        <Col md={6}>
                            <Card className="h-100 border">
                                <CardBody className="d-flex align-items-center gap-3">
                                    <div className="avatar-sm bg-success-subtle rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:arrow-down-broken" className="text-success fs-20" />
                                    </div>
                                    <div>
                                        <small className="text-muted d-block">Total Debit</small>
                                        <h5 className="mb-0 text-success">
                                            {entry.currency_code} {formatAmount(entry.total_debit)}
                                        </h5>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={6}>
                            <Card className="h-100 border">
                                <CardBody className="d-flex align-items-center gap-3">
                                    <div className="avatar-sm bg-danger-subtle rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:arrow-up-broken" className="text-danger fs-20" />
                                    </div>
                                    <div>
                                        <small className="text-muted d-block">Total Credit</small>
                                        <h5 className="mb-0 text-danger">
                                            {entry.currency_code} {formatAmount(entry.total_credit)}
                                        </h5>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* ── Signatory / Approval Hierarchy ─────────────── */}
                {signatoryEntries.length > 0 && (
                    <Card className="mb-3">
                        <CardHeader>
                            <div className="d-flex justify-content-between align-items-center">
                                <h6 className="mb-0 d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:chart-2-broken" />
                                    Approval Hierarchy
                                </h6>
                                <small className="text-muted">
                                    {totalApproved}/{signatoryEntries.length} approved
                                </small>
                            </div>

                            {/* Progress bar */}
                            <div className="mt-2">
                                <div className="progress" style={{ height: '6px' }}>
                                    <div
                                        className={`progress-bar ${approvalProgress === 100 ? 'bg-success' : 'bg-primary'}`}
                                        style={{ width: `${approvalProgress}%`, transition: 'width .4s ease' }}
                                    />
                                </div>
                                <div className="d-flex justify-content-between mt-1">
                                    {signatoryEntries.map(([seq, layer]) => (
                                        <small
                                            key={seq}
                                            className={`text-${STATUS_VARIANTS[layer.status] || 'muted'}`}
                                            style={{ flex: 1, textAlign: 'center', fontSize: '0.7rem' }}
                                        >
                                            {layer.sequence_approver_informtion?.full_name?.split(' ')[0]
                                                || layer.extra_informations?.original_approver_name?.split(' ')[0]
                                                || `Step ${seq}`}
                                        </small>
                                    ))}
                                </div>
                            </div>
                        </CardHeader>
                        <CardBody>
                            {signatoryEntries.map(([seq, layer]) => (
                                <SignatoryCard key={seq} seq={seq} layer={layer} />
                            ))}
                        </CardBody>
                    </Card>
                )}

                {/* ── Narration / Reference ───────────────────────── */}
                {(entry.narration || entry.reference) && (
                    <Row className="mb-3">
                        {entry.reference && (
                            <Col md={entry.narration ? 6 : 12}>
                                <Card className="border h-100">
                                    <CardHeader><h6 className="mb-0">Reference</h6></CardHeader>
                                    <CardBody>
                                        <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{entry.reference}</p>
                                    </CardBody>
                                </Card>
                            </Col>
                        )}
                        {entry.narration && (
                            <Col md={entry.reference ? 6 : 12}>
                                <Card className="border h-100">
                                    <CardHeader><h6 className="mb-0">Narration</h6></CardHeader>
                                    <CardBody>
                                        <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{entry.narration}</p>
                                    </CardBody>
                                </Card>
                            </Col>
                        )}
                    </Row>
                )}

                {/* ── Timeline ────────────────────────────────────── */}
                {(entry.created_at || entry.updated_at) && (
                    <Card className="border">
                        <CardHeader><h6 className="mb-0">Timeline</h6></CardHeader>
                        <CardBody>
                            <Row>
                                {entry.created_at && (
                                    <Col md={6}>
                                        <InfoField label="Created At" value={formatDate(entry.created_at)} />
                                    </Col>
                                )}
                                {entry.updated_at && (
                                    <Col md={6}>
                                        <InfoField label="Last Updated" value={formatDate(entry.updated_at)} />
                                    </Col>
                                )}
                            </Row>
                        </CardBody>
                    </Card>
                )}
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>
                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                    Close
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default JournalEntryDetailsModal;