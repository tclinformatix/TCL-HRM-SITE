import { useState, useEffect } from "react";
import { Modal, Button, Alert, Spinner, Badge, Collapse, Table } from "react-bootstrap";
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatTime from "@/utils/formatTime";
import formatDate from "@/utils/formatDate";
import formatDateText from "@/utils/formatDateText";

// ─── Helpers ────────────────────────────────────────────────────────────────

const ACTION_CONFIG = {
    CREATE: { variant: 'success', icon: 'solar:add-circle-bold',              label: 'Create' },
    UPDATE: { variant: 'primary', icon: 'solar:pen-2-bold',                   label: 'Update' },
    DELETE: { variant: 'danger',  icon: 'solar:trash-bin-minimalistic-bold',  label: 'Delete' },
};

const getActionConfig = (action) =>
    ACTION_CONFIG[action?.toUpperCase()] ?? { variant: 'secondary', icon: 'solar:history-bold', label: action };

const formatTimestamp = (ts) => {
    if (!ts) return '—';
    return `${formatDateText(ts)} ${formatTime(ts)}`;
};

// ─── Sub-components ─────────────────────────────────────────────────────────

const ChangesTable = ({ changes }) => {
    if (!changes?.length) {
        return <p className="text-muted small mb-0 ps-2">No field-level changes recorded.</p>;
    }

    return (
        <Table size="sm" bordered className="mb-0 small">
            <thead className="table-light">
                <tr>
                    <th>Field</th>
                    <th>Old Value</th>
                    <th>New Value</th>
                </tr>
            </thead>
            <tbody>
                {changes.map((change, idx) => (
                    <tr key={idx}>
                        <td className="fw-semibold text-nowrap">{change.field_name || change.field}</td>
                        <td>
                            <span className="text-danger">
                                {change.old_value ?? <em className="text-muted">—</em>}
                            </span>
                        </td>
                        <td>
                            <span className="text-success">
                                {change.new_value ?? <em className="text-muted">—</em>}
                            </span>
                        </td>
                    </tr>
                ))}
            </tbody>
        </Table>
    );
};

const HistoryRecord = ({ record, isExpanded, onToggle }) => {
    const config = getActionConfig(record.action);

    return (
        <div className="border rounded mb-2 overflow-hidden">
            {/* ── Header row (always visible) ── */}
            <div
                className="d-flex align-items-center justify-content-between px-3 py-2 bg-light"
                onClick={onToggle}
                style={{ cursor: 'pointer', userSelect: 'none' }}
            >
                <div className="d-flex align-items-center gap-2 flex-wrap">
                    {/* Expand chevron */}
                    <IconifyIcon
                        icon={isExpanded ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                        style={{ fontSize: '0.8rem', color: '#6c757d' }}
                    />

                    {/* Action badge */}
                    <Badge bg={config.variant} className="d-flex align-items-center gap-1">
                        <IconifyIcon icon={config.icon} style={{ fontSize: '1rem' }} />
                        {config.label}
                    </Badge>

                    {/* Summary */}
                    <span className="text-dark fw-semibold">{record.summary}</span>

                    {/* Performer */}
                    <span className="small text-muted">
                        <IconifyIcon icon="solar:user-bold" className="me-1" />
                        {record.performed_by}
                    </span>
                </div>

                <div className="d-flex align-items-center gap-2">
                    {record.changes_count > 0 && (
                        <Badge bg="secondary" pill>{record.changes_count} change{record.changes_count !== 1 ? 's' : ''}</Badge>
                    )}
                    <span className="small text-muted text-nowrap">
                        <IconifyIcon icon="solar:clock-circle-bold" className="me-1" />
                        {formatTimestamp(record.timestamp)}
                    </span>
                </div>
            </div>

            {/* ── Collapsible detail body ── */}
            <Collapse in={isExpanded}>
                <div>
                    <div className="px-3 py-2 border-top bg-white">

                        {/* Meta info row */}
                        <div className="d-flex flex-wrap gap-3 small text-muted">
                            <span>
                                <IconifyIcon icon="solar:shield-user-bold" className="me-1" />
                                <strong>User type:</strong> {record.user_type}
                            </span>
                            {/* <span>
                                <IconifyIcon icon="solar:global-bold" className="me-1" />
                                <strong>IP:</strong> {record.ip_address || '—'}
                            </span> */}
                        </div>

                        {/* Description */}
                        {record.description && (
                            <Alert variant="light" className="py-2 px-3 mb-3 border">
                                <IconifyIcon icon="solar:document-text-bold" className="me-2" />
                                {record.description}
                            </Alert>
                        )}

                        {/* Changes table */}

                        {record.changes_made && record.changes_made.length > 0 && (
                            <>
                                <ChangesTable changes={record.changes_made} />
                                {/* <div className="mt-2 ps-3">
                                    <small className="text-muted d-block mb-1">
                                        <strong>Changes ({record.changes_count}):</strong>
                                    </small>
                                    <ul className="mb-0" style={{ fontSize: '0.85rem' }}>
                                        {record.changes_made.map((change, idx) => (
                                            <li key={idx} className="mb-1">
                                                <span className="text-muted">{change.display}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div> */}
                            </>
                        )}
                    </div>
                </div>
            </Collapse>
        </div>
    );
};

// ─── Main Modal ──────────────────────────────────────────────────────────────

const RecordHistoryModal = ({ show, onHide, fetchData, modelName }) => {
    const [historyData, setHistoryData] = useState(null);
    const [loading, setLoading]         = useState(false);
    const [error, setError]             = useState('');
    const [expandedIds, setExpandedIds] = useState(new Set());

    // Load when modal opens; reset when it closes
    useEffect(() => {
        if (show) {
            loadHistory();
        } else {
            setHistoryData(null);
            setError('');
            setExpandedIds(new Set());
        }
    }, [show]);

    const loadHistory = async () => {
        setLoading(true);
        setError('');
        try {
            const data = await fetchData();
            setHistoryData(data);
        } catch (err) {
            setError(err.message || 'Failed to load history.');
        } finally {
            setLoading(false);
        }
    };

    const toggleRecord = (id) => {
        setExpandedIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const expandAll   = () => setExpandedIds(new Set(historyData.history.map(r => r.id)));
    const collapseAll = () => setExpandedIds(new Set());
    const records = historyData?.history ?? [];

    return (
        <Modal show={show} onHide={onHide} size="xl" centered scrollable>
            <Modal.Header closeButton className="border-bottom">
                <Modal.Title className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:history-bold" />
                    Record History
                    {modelName && <span className="text-muted small fw-normal">— {modelName}</span>}
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
                {historyData && !loading && (
                    <Alert variant="light" className="border mb-2 py-2">
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                            <div className=" text-muted">
                                <Badge bg="secondary">
                                    <IconifyIcon icon="solar:database-bold" className="me-1" />
                                    {historyData.total_changes ?? 0} total changes
                                </Badge>
                            </div>
                            {/* <div className="d-flex gap-2 flex-wrap">
                                <Button variant="outline-primary" size="sm" onClick={expandAll}>
                                    <IconifyIcon
                                        icon={'solar:alt-arrow-down-bold'}
                                        style={{ fontSize: '0.8rem', color: '#6c757d' }}
                                    />
                                </Button>
                                <Button variant="primary"  onClick={collapseAll}>
                                    <IconifyIcon
                                        icon={'solar:alt-arrow-up-bold'}
                                        style={{ fontSize: '0.8rem', color: '#6c757d' }}
                                    />
                                </Button>
                            </div> */}
                        </div>
                    </Alert>
                )}

                {loading && (
                    <div className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                        <p className="mt-3 text-muted small">Loading history…</p>
                    </div>
                )}

                {error && (
                    <Alert variant="danger" dismissible onClose={() => setError('')}>
                        <IconifyIcon icon="solar:danger-triangle-bold" className="me-2" />
                        {error}
                    </Alert>
                )}

                {/* ── History list ── */}
                {!loading && !error && (
                    <>
                        {records.length === 0 ? (
                            <Alert variant="info" className="mb-0">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                No history records found for this entry.
                            </Alert>
                        ) : (
                            <>
                                {records.map(record => (
                                    <HistoryRecord
                                        key={record.id}
                                        record={record}
                                        isExpanded={expandedIds.has(record.id)}
                                        onToggle={() => toggleRecord(record.id)}
                                    />
                                ))}
                            </>
                        )}
                    </>
                )}
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>
                    <IconifyIcon icon="solar:close-circle-bold" className="me-1" />
                    Close
                </Button>
                {!loading && (
                    <Button variant="primary" onClick={loadHistory}>
                        <IconifyIcon icon="solar:refresh-bold" className="me-1" />
                        Refresh
                    </Button>
                )}
            </Modal.Footer>
        </Modal>
    );
};

export default RecordHistoryModal;