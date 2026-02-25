import { useEffect, useState } from 'react';
import {
    Modal, Row, Col, Card, CardBody, CardHeader,
    Badge, Button, Spinner, Table, Alert,
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';


// ─── Helpers ──────────────────────────────────────────────────────────────────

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
const Field = ({ label, children }) => (
    <div className="mb-2">
        <small className="text-muted d-block">{label}</small>
        <span className="fw-medium">{children ?? '—'}</span>
    </div>
);

// ─── Signatory Table Row ──────────────────────────────────────────────────────
const SignatoryRow = ({ seq, layer }) => {
    const approver = layer.sequence_approver_informtion ?? {};
    const extra    = layer.extra_informations ?? {};
    const name     = approver.full_name  || extra.original_approver_name  || '—';
    const empId    = approver.id         || extra.original_approver_employee_id || '—';
    const company  = extra.original_approver_company;
    const actBy    = extra.original_action_by_name;
    const actById  = extra.original_action_by_employee_id;

    return (
        <tr>
            <td className="text-center ps-3">
                <Badge bg="light" text="dark" className="border">#{seq}</Badge>
            </td>
            <td>
                <div className="fw-medium">{name}</div>
                <small className="text-muted">{empId}</small>
            </td>
            <td><small>{approver.designation_title || '—'}</small></td>
            <td><small>{company || '—'}</small></td>
            <td>
                {actBy
                    ? <><div className="fw-medium">{actBy}</div><small className="text-muted">{actById}</small></>
                    : <small className="text-muted">—</small>}
            </td>
            <td><small>{layer.action_at || '—'}</small></td>
            <td className="pe-3"><StatusBadge status={layer.status} /></td>
        </tr>
    );
};

// ─── Main Modal ───────────────────────────────────────────────────────────────
const JournalEntryDetailsModal = ({ show, onHide, fetchEntry }) => {
    const [entry,   setEntry]   = useState(null);
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState('');

    useEffect(()=>{
        if(!show) return;
        (async ()=>{
            setLoading(true);
            setError('');
            setEntry(null);
            try{
                const data = await fetchEntry();
                if(data) setEntry(data);
            } 
            catch(error){
                setEntry(null);
                setError(error.message || 'Failed to load entry details.');
            }
            finally{
                setLoading(false);
            }
        })();
    }, [show])

    //console.log(entry);

    const signatories = entry?.signatory_details
        ? Object.entries(entry.signatory_details).sort(([a], [b]) => Number(a) - Number(b))
        : [];

    const totalApproved = signatories.filter(([, l]) => l.status === 'Approved').length;
    const progressPct   = signatories.length
        ? Math.round((totalApproved / signatories.length) * 100) : 0;

    const totalDebit  = entry?.lines?.reduce((s, l) => s + parseFloat(l.debit  || 0), 0) ?? 0;
    const totalCredit = entry?.lines?.reduce((s, l) => s + parseFloat(l.credit || 0), 0) ?? 0;
    const isBalanced  = Math.abs(totalDebit - totalCredit) < 0.001;

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="xl" scrollable centered>
            <Modal.Header closeButton>
                <Modal.Title className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:document-text-broken" className="fs-18" />
                    {entry
                        ? <>{entry.doc_no || 'DRAFT'} <small className="text-muted fw-normal">— {entry.journal_name}</small></>
                        : 'Journal Entry Details'
                    }
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>

                {/* ── Loading ──────────────────────────────────────── */}
                {loading && (
                    <div className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-2 text-muted small">Loading entry details…</p>
                    </div>
                )}

                {/* ── Error ────────────────────────────────────────── */}
                {!loading && error && (
                    <Alert variant="danger" className="d-flex align-items-center gap-2 mb-0">
                        <IconifyIcon icon="solar:danger-circle-broken" className="fs-18 flex-shrink-0" />
                        {error}
                    </Alert>
                )}

                {/* ── Main Content ─────────────────────────────────── */}
                {!loading && entry && (
                    <>
                        {/* ── Entry Summary Card ───────────────────── */}
                        <Card className="mb-3 border">
                            <CardBody>
                                <Row className="g-3">
                                    <Col xs={6} md={3}>
                                        <Field label="Document No">
                                            <strong>{entry.doc_no || 'DRAFT'}</strong>
                                        </Field>
                                    </Col>
                                    <Col xs={6} md={2}>
                                        <Field label="Status">
                                            <StatusBadge status={entry.status} />
                                        </Field>
                                    </Col>
                                    <Col xs={6} md={2}>
                                        <Field label="Date">{formatDate(entry.date)}</Field>
                                    </Col>
                                    <Col xs={6} md={2}>
                                        <Field label="Period">{entry.period_name}</Field>
                                    </Col>
                                    <Col xs={6} md={2}>
                                        <Field label="Currency">{entry.currency_code}</Field>
                                    </Col>
                                    <Col xs={6} md={1}>
                                        <Field label="Lines">{entry.lines?.length ?? 0}</Field>
                                    </Col>
                                </Row>
                                <Row className="g-3 mt-0">
                                    <Col md={4}>
                                        <Field label="Journal">
                                            {entry.journal_name}
                                            {entry.journal_code &&
                                                <small className="text-muted ms-1">({entry.journal_code})</small>}
                                        </Field>
                                    </Col>
                                    {entry.reference && (
                                        <Col md={4}>
                                            <Field label="Reference">{entry.reference}</Field>
                                        </Col>
                                    )}
                                    {entry.narration && (
                                        <Col md={entry.reference ? 4 : 8}>
                                            <Field label="Narration">{entry.narration}</Field>
                                        </Col>
                                    )}
                                </Row>
                            </CardBody>
                        </Card>

                        {/* ── Journal Lines ────────────────────────── */}
                        {entry.lines?.length > 0 && (
                            <Card className="mb-3 border">
                                <CardHeader className="d-flex justify-content-between align-items-center">
                                    <h6 className="mb-0 d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:list-broken" />
                                        Journal Lines
                                    </h6>
                                    <Badge bg={isBalanced ? 'success' : 'danger'} className="d-flex align-items-center gap-1">
                                        <IconifyIcon icon={isBalanced
                                            ? 'solar:check-circle-broken'
                                            : 'solar:danger-circle-broken'}
                                        />
                                        {isBalanced ? 'Balanced' : 'Unbalanced'}
                                    </Badge>
                                </CardHeader>
                                <CardBody className="p-0">
                                    <Table hover size="sm" className="mb-0 align-middle">
                                        <thead className="table-light">
                                            <tr>
                                                <th className="ps-3" style={{ width: 40 }}>#</th>
                                                <th>Account</th>
                                                <th>Cost Center</th>
                                                <th>Description</th>
                                                <th className="text-end">Debit</th>
                                                <th className="text-end pe-3">Credit</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {entry.lines.map((line) => (
                                                <tr key={line.id}>
                                                    <td className="ps-3 text-muted">{line.line_no}</td>
                                                    <td>
                                                        <div>{line.account_name}</div>
                                                        <small className="text-muted">{line.account_code}</small>
                                                    </td>
                                                    <td><small>{line.cost_center_name || '—'}</small></td>
                                                    <td><small className="text-muted">{line.description || '—'}</small></td>
                                                    <td className="text-end">
                                                        {parseFloat(line.debit) > 0
                                                            ? <span className="text-success fw-medium">{formatAmount(line.debit)}</span>
                                                            : <span className="text-muted">—</span>}
                                                    </td>
                                                    <td className="text-end pe-3">
                                                        {parseFloat(line.credit) > 0
                                                            ? <span className="text-danger fw-medium">{formatAmount(line.credit)}</span>
                                                            : <span className="text-muted">—</span>}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                        <tfoot className="table-light fw-semibold">
                                            <tr>
                                                <td colSpan={4} className="text-end ps-3">Total ({entry.currency_code})</td>
                                                <td className="text-end text-success">{formatAmount(totalDebit)}</td>
                                                <td className="text-end pe-3 text-danger">{formatAmount(totalCredit)}</td>
                                            </tr>
                                        </tfoot>
                                    </Table>
                                </CardBody>
                            </Card>
                        )}

                        {/* ── Approval Hierarchy ───────────────────── */}
                        {signatories.length > 0 && (
                            <Card className="border">
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <h6 className="mb-0 d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:chart-2-broken" />
                                            Approval Hierarchy
                                        </h6>
                                        <small className="text-muted">
                                            {totalApproved}/{signatories.length} approved
                                        </small>
                                    </div>
                                    <div className="progress" style={{ height: '5px' }}>
                                        <div
                                            className={`progress-bar ${progressPct === 100 ? 'bg-success' : 'bg-primary'}`}
                                            style={{ width: `${progressPct}%`, transition: 'width .4s ease' }}
                                        />
                                    </div>
                                </CardHeader>
                                <CardBody className="p-0">
                                    <Table hover size="sm" className="mb-0 align-middle">
                                        <thead className="table-light">
                                            <tr>
                                                <th className="ps-3 text-center" style={{ width: 60 }}>Step</th>
                                                <th>Approver</th>
                                                <th>Designation</th>
                                                <th>Company</th>
                                                <th>Action By</th>
                                                <th>Timestamp</th>
                                                <th className="pe-3">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {signatories.map(([seq, layer]) => (
                                                <SignatoryRow key={seq} seq={seq} layer={layer} />
                                            ))}
                                        </tbody>
                                    </Table>
                                </CardBody>
                            </Card>
                        )}
                    </>
                )}
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={onHide} disabled={loading}>
                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                    Close
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default JournalEntryDetailsModal;