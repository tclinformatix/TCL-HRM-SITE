import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Button, Alert, Row, Col, Card, CardBody, Badge, Spinner, Modal, OverlayTrigger, Tooltip,
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi';
import { useModal } from '@/hooks/useModalView';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import TableView from '@/components/TableView';

// ─── Constants ────────────────────────────────────────────────────────────────

const TASK_ID = signatoryApprovalApi.taskTypes.find(t => t.name === 'journalentry')?.id ?? 36;

const STATUS_META = {
    Pending:  { color: 'warning', icon: 'solar:clock-circle-broken'   },
    Approved: { color: 'success', icon: 'solar:check-circle-broken'   },
    Rejected: { color: 'danger',  icon: 'solar:close-circle-broken'   },
};

const statusBadge = (status) => (
    <Badge bg={STATUS_META[status]?.color ?? 'secondary'} className="d-inline-flex align-items-center gap-1">
        <IconifyIcon icon={STATUS_META[status]?.icon ?? 'solar:question-circle-broken'} />
        {status}
    </Badge>
);

const COLUMNS = [
    { key: 'layer_name',      label: 'Layer',        render: (v) => <span className="fw-medium">{v}</span> },
    { key: 'sequence',        label: 'Seq',           render: (v) => <Badge bg="secondary" pill>#{v}</Badge> },
    { key: 'role_type',       label: 'Role',          render: (v) => <span className="text-capitalize text-muted small">{v}</span> },
    { key: 'approvers_count', label: 'Approvers',     align: 'center', render: (v) => <Badge bg="light" text="dark">{v}</Badge> },
    { key: 'status',          label: 'Status',        render: (v) => statusBadge(v) },
    { key: 'created_at',      label: 'Submitted At',  render: (v) => v ? new Date(v).toLocaleString() : '—' },
];

// ─── Approval History ─────────────────────────────────────────────────────────

/**
 * Renders a compact, sequence-grouped timeline of all approval actions.
 * Each sequence shows its overall outcome and a condensed list of approver actions.
 */
const ApprovalHistory = ({ history }) => {
    const sequences = history ? Object.entries(history) : [];
    if (!sequences.length) return <p className="text-muted small mb-0">No history recorded yet.</p>;

    return (
        <div className="d-flex flex-column gap-2">
            {sequences.map(([seqLabel, approverEntries], seqIdx) => {
                // Derive sequence-level outcome from the last meta_data entry across all approvers
                const allMetas = approverEntries.flatMap(entry =>
                    Object.entries(Object.values(entry)[0]?.meta_data ?? {})
                        .map(([ts, m]) => ({ ts, ...m }))
                ).sort((a, b) => new Date(a.ts) - new Date(b.ts));

                const latestMeta    = allMetas.at(-1);
                const seqOutcome    = latestMeta?.layer_new_status ?? 'Pending';
                const seqColor      = STATUS_META[seqOutcome]?.color ?? 'secondary';
                const isOverridden  = latestMeta?.override ?? false;

                return (
                    <div key={seqLabel} className="border rounded overflow-hidden">
                        {/* ── Sequence header ───────────────────────── */}
                        <div className={`d-flex align-items-center justify-content-between px-3 py-2 bg-${seqColor} bg-opacity-10 border-bottom`}>
                            <div className="d-flex align-items-center gap-2">
                                <span className={`fw-semibold text-${seqColor} small`}>
                                    {seqLabel}
                                </span>
                                {isOverridden && (
                                    <OverlayTrigger overlay={<Tooltip>This sequence was overridden</Tooltip>}>
                                        <Badge bg="info" className="fw-normal small">
                                            <IconifyIcon icon="solar:shield-warning-broken" className="me-1" />
                                            Override
                                        </Badge>
                                    </OverlayTrigger>
                                )}
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                {latestMeta?.main_approval_status && (
                                    <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                                        Doc: <strong>{latestMeta.main_approval_status}</strong>
                                    </span>
                                )}
                                {statusBadge(seqOutcome)}
                            </div>
                        </div>

                        {/* ── Per-approver rows ────────────────────── */}
                        <div>
                            {approverEntries.map((entry, i) => {
                                const [name, info]      = Object.entries(entry)[0];
                                const metaEntries       = Object.entries(info.meta_data ?? {})
                                    .sort(([a], [b]) => new Date(a) - new Date(b));
                                const [ts, meta]        = metaEntries.at(-1) ?? [];
                                const action            = meta?.override_action ?? info.status;
                                const actionColor       = STATUS_META[action]?.color ?? 'secondary';
                                const actedBy           = meta?.override
                                    ? `Override by ${meta.employee_name}`
                                    : meta?.employee_name ?? null;

                                return (
                                    <div
                                        key={i}
                                        className={`d-flex align-items-center gap-3 px-3 py-2 ${i < approverEntries.length - 1 ? 'border-bottom' : ''}`}
                                        style={{ fontSize: '0.82rem' }}
                                    >
                                        {/* Status dot */}
                                        <span
                                            className={`rounded-circle bg-${actionColor} flex-shrink-0`}
                                            style={{ width: 8, height: 8, marginTop: 1 }}
                                        />

                                        {/* Name & acted-by */}
                                        <div className="flex-grow-1 min-w-0">
                                            <span className="fw-medium text-truncate d-block">{name}</span>
                                            {actedBy && (
                                                <span className="text-muted d-block" style={{ fontSize: '0.72rem' }}>
                                                    {meta?.override && (
                                                        <IconifyIcon icon="solar:shield-warning-broken" className="text-info me-1" />
                                                    )}
                                                    {actedBy}
                                                </span>
                                            )}
                                        </div>

                                        {/* Action + timestamp */}
                                        <div className="text-end flex-shrink-0">
                                            <Badge bg={actionColor} className="fw-normal mb-1">{action}</Badge>
                                            {ts && (
                                                <span className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                                                    {new Date(ts).toLocaleString()}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

// ─── Approval Detail Modal ────────────────────────────────────────────────────

const ApprovalDetailModal = ({
    show, onHide, detail, detailLoading,
    canAction, canOverride, canUpdate, canDelete,
    submitting,
    onApprove, onReject, onOverrideApprove, onOverrideReject,
}) => (
    <Modal show={show} onHide={onHide} size="lg" scrollable centered>
        <Modal.Header closeButton>
            <Modal.Title className="fs-6 fw-semibold d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:shield-check-broken" className="fs-20 text-primary" />
                {detail?.layer_name ?? 'Approval Detail'}
            </Modal.Title>
        </Modal.Header>

        <Modal.Body>
            {detailLoading ? (
                <div className="text-center py-5 text-muted">
                    <Spinner size="sm" className="me-2" /> Loading…
                </div>
            ) : detail ? (
                <>
                    {/* ── Summary ─────────────────────────────────── */}
                    <Row className="g-2 mb-3">
                        {[
                            { label: 'Engine',   value: detail.engine_name },
                            { label: 'Layer',    value: detail.layer_name },
                            { label: 'Sequence', value: `#${detail.sequence}` },
                            { label: 'Role',     value: <span className="text-capitalize">{detail.role_type}</span> },
                            { label: 'Status',   value: statusBadge(detail.status) },
                        ].map(({ label, value }) => (
                            <Col xs={6} md={4} key={label}>
                                <div className="border rounded p-2 bg-light h-100">
                                    <small className="text-muted d-block">{label}</small>
                                    <span className="fw-medium">{value ?? '—'}</span>
                                </div>
                            </Col>
                        ))}
                    </Row>

                    {/* ── Assigned approvers ──────────────────────── */}
                    {detail.role_approvers?.length > 0 && (
                        <div className="mb-3">
                            <p className="fw-semibold mb-2 small text-uppercase text-muted">Assigned Approvers</p>
                            <div className="d-flex flex-wrap gap-2">
                                {detail.role_approvers.map(a => (
                                    <Badge key={a.id} bg="primary" className="fw-normal px-2 py-1">
                                        <IconifyIcon icon="solar:user-broken" className="me-1" />
                                        {a.employee_full_name}
                                        <span className="opacity-75 ms-1">({a.employee_id})</span>
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ── Approval History ────────────────────────── */}
                    <div>
                        <p className="fw-semibold mb-2 small text-uppercase text-muted">Approval History</p>
                        <ApprovalHistory history={detail.history} />
                    </div>
                </>
            ) : (
                <p className="text-muted text-center py-4">No detail available.</p>
            )}
        </Modal.Body>

        <Modal.Footer className="d-flex justify-content-between">
            {/* Override — left, gated by canDelete (powerful action) */}
            <div className="d-flex gap-2">
                {canDelete && canOverride && (
                    <>
                        <Button variant="outline-success" size="sm" onClick={onOverrideApprove} disabled={submitting}>
                            <IconifyIcon icon="solar:shield-check-broken" className="me-1" /> Override Approve
                        </Button>
                        <Button variant="outline-danger" size="sm" onClick={onOverrideReject} disabled={submitting}>
                            <IconifyIcon icon="solar:shield-cross-broken" className="me-1" /> Override Reject
                        </Button>
                    </>
                )}
            </div>
            {/* Primary actions — right, gated by canUpdate */}
            <div className="d-flex gap-2">
                <Button variant="light" size="sm" onClick={onHide} disabled={submitting}>Close</Button>
                {canUpdate && canAction && (
                    <>
                        <Button variant="danger" size="sm" onClick={onReject} disabled={submitting}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Reject
                        </Button>
                        <Button variant="success" size="sm" onClick={onApprove} disabled={submitting}>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" /> Approve
                        </Button>
                    </>
                )}
            </div>
        </Modal.Footer>
    </Modal>
);

// ─── Main Component ───────────────────────────────────────────────────────────

const JournalApprovalTab = ({ uiPermissions, showAlert, initialApprovalId = null }) => {

    // ── State ─────────────────────────────────────────────────────────────────
    const [approvals,     setApprovals]     = useState([]);
    const [selectedId,    setSelectedId]    = useState(null);   // only the ID; object derived via useMemo
    const [detail,        setDetail]        = useState(null);
    const [canAction,     setCanAction]     = useState(false);
    const [canOverride,   setCanOverride]   = useState(false);
    const [loading,       setLoading]       = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [submitting,    setSubmitting]    = useState(false);
    const [modalError,    setModalError]    = useState('');

    // Derive the selected approval object from the list — no duplicate state
    const selectedApproval = useMemo(
        () => approvals.find(a => a.id === selectedId) ?? null,
        [approvals, selectedId]
    );

    // Modals
    const detailModal          = useModal();
    const approveModal         = useModal();
    const rejectModal          = useModal();
    const overrideApproveModal = useModal();
    const overrideRejectModal  = useModal();

    // ── Lifecycle ─────────────────────────────────────────────────────────────

    // Initial fetch; if initialApprovalId was provided, open its modal after load
    useEffect(() => {
        fetchApprovals(initialApprovalId);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const showModalError = useCallback((msg) => {
        setModalError(msg);
        setTimeout(() => setModalError(''), 5000);
    }, []);

    // ─── API ──────────────────────────────────────────────────────────────────

    const fetchApprovals = useCallback(async (autoOpenId = null) => {
        setLoading(true);
        try {
            const data = await signatoryApprovalApi.getEmployeeApprovals(TASK_ID);
            setApprovals(data ?? []);
            // Auto-open if a valid ID was passed (e.g. from URL param)
            if (autoOpenId) openDetail(autoOpenId);
        } catch (err) {
            showAlert(err.message || 'Failed to load approvals', 'danger');
        } finally {
            setLoading(false);
        }
    }, [showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    /**
     * Opens the detail modal for a given approval ID.
     * Fetches detail + canAction in parallel, then canOverride using fields from detail.
     */
    const openDetail = useCallback(async (id) => {
        setSelectedId(id);
        setDetail(null);
        setCanAction(false);
        setCanOverride(false);
        setModalError('');
        detailModal.show();
        setDetailLoading(true);
        try {
            const [detailData, actionData] = await Promise.all([
                signatoryApprovalApi.getApprovalDetail(id),
                signatoryApprovalApi.canAction(id),
            ]);
            setDetail(detailData);
            setCanAction(actionData?.can_action ?? false);

            // canOverride needs content_type + object_id — sourced from detail response
            const overrideData = await signatoryApprovalApi.canOverride(
                detailData.task_content_type,
                detailData.task_object_id,
            );
            setCanOverride(overrideData?.can_override ?? false);
        } catch (err) {
            showAlert(err.message || 'Failed to load approval detail', 'danger');
        } finally {
            setDetailLoading(false);
        }
    }, [detailModal, showAlert]);

    const closeDetailModal = useCallback(() => {
        detailModal.hide();
        setSelectedId(null);
        setDetail(null);
    }, [detailModal]);

    /**
     * Factory: all four action handlers share the same structure.
     * Accepts an apiCall thunk and resolves the confirm modal + success flow.
     */
    const makeActionHandler = useCallback((apiCall, successMsg, confirmModal) => async () => {
        setSubmitting(true);
        try {
            await apiCall();
            showAlert(successMsg, 'success');
            confirmModal.hide();
            closeDetailModal();
            fetchApprovals();
        } catch (err) {
            showModalError(err.message || 'Action failed');
        } finally {
            setSubmitting(false);
        }
    }, [closeDetailModal, fetchApprovals, showAlert, showModalError]);

    const handleApprove = useMemo(() =>
        makeActionHandler(
            () => signatoryApprovalApi.approve(selectedId),
            'Entry approved successfully',
            approveModal,
        ), [makeActionHandler, selectedId, approveModal]);

    const handleReject = useMemo(() =>
        makeActionHandler(
            () => signatoryApprovalApi.reject(selectedId),
            'Entry rejected successfully',
            rejectModal,
        ), [makeActionHandler, selectedId, rejectModal]);

    const handleOverrideApprove = useMemo(() =>
        makeActionHandler(
            () => signatoryApprovalApi.overrideApprove(detail?.task_content_type, detail?.task_object_id),
            'Override approval submitted',
            overrideApproveModal,
        ), [makeActionHandler, detail, overrideApproveModal]);

    const handleOverrideReject = useMemo(() =>
        makeActionHandler(
            () => signatoryApprovalApi.overrideReject(detail?.task_content_type, detail?.task_object_id),
            'Override rejection submitted',
            overrideRejectModal,
        ), [makeActionHandler, detail, overrideRejectModal]);

    // ─── Table ────────────────────────────────────────────────────────────────

    const tableActions = useMemo(() => [
        {
            key: 'view',
            label: 'View Detail',
            icon: 'solar:eye-broken',
            variant: 'soft-primary',
            visible: uiPermissions.canView,
            onClick: (r) => openDetail(r.id),
        },
    ].filter(a => a.visible !== false), [uiPermissions.canView, openDetail]);

    // ─── Render ───────────────────────────────────────────────────────────────

    return (
        <>
            <div className="p-3">
                <Alert variant="primary" className="mb-3">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    <small>Journal entries awaiting your approval. Click a row or use the action button to review and take action.</small>
                </Alert>

                {/* ── Toolbar ───────────────────────────────────────── */}
                <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-medium">
                        Pending Approvals
                        <span className="text-muted ms-2 small">({approvals.length} records)</span>
                    </span>
                    <Button variant="outline-secondary" size="sm" onClick={() => fetchApprovals()} disabled={loading}>
                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                        {loading ? 'Refreshing…' : 'Refresh'}
                    </Button>
                </div>

                {/* ── Table ─────────────────────────────────────────── */}
                <Card className="border">
                    <CardBody className="p-0">
                        <TableView
                            data={approvals} columns={COLUMNS} actions={tableActions}
                            loading={loading} bordered
                            emptyText="No pending approvals found."
                            onRowClick={uiPermissions.canView ? (r) => openDetail(r.id) : undefined}
                        />
                    </CardBody>
                </Card>
            </div>

            {/* ── Detail Modal ──────────────────────────────────────── */}
            <ApprovalDetailModal
                show={detailModal.open}       onHide={closeDetailModal}
                detail={detail}               detailLoading={detailLoading}
                canAction={canAction}         canOverride={canOverride}
                canUpdate={uiPermissions.canUpdate}
                canDelete={uiPermissions.canDelete}
                submitting={submitting}
                onApprove={approveModal.show} onReject={rejectModal.show}
                onOverrideApprove={overrideApproveModal.show}
                onOverrideReject={overrideRejectModal.show}
            />

            {/* ── Confirm Modals ────────────────────────────────────── */}
            {[
                { modal: approveModal,         onConfirm: handleApprove,         variant: 'success', msg: `Approve layer "${detail?.layer_name}"?` },
                { modal: rejectModal,          onConfirm: handleReject,          variant: 'danger',  msg: `Reject layer "${detail?.layer_name}"?` },
                { modal: overrideApproveModal, onConfirm: handleOverrideApprove, variant: 'success', msg: `Override approve "${detail?.layer_name}"? This bypasses all remaining layers.` },
                { modal: overrideRejectModal,  onConfirm: handleOverrideReject,  variant: 'danger',  msg: `Override reject "${detail?.layer_name}"? This bypasses all remaining layers.` },
            ].map(({ modal, onConfirm, variant, msg }) => (
                <ActionConfirmModal
                    key={msg}
                    show={modal.open}     onHide={modal.hide}
                    onConfirm={onConfirm} variant={variant}
                    itemName={detail?.layer_name}
                    message={msg}
                    error={modalError}    submitting={submitting}
                />
            ))}
        </>
    );
};

export default JournalApprovalTab;