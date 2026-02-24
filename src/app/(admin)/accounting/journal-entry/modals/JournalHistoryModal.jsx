import { Modal, Button, Table, Badge, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const JournalHistoryModal = ({ show, onHide, entry }) => {
    if (!entry) return null;

    const history = entry.journal_entry_history?.history || [];
    const metadata = entry.journal_entry_history || {};

    const getActionBadge = (action) => {
        const actionColors = {
            'CREATE': 'success',
            'UPDATE': 'primary',
            'DELETE': 'danger',
            'POST': 'info',
            'REVERSE': 'warning',
            'ARCHIVE': 'secondary'
        };
        return actionColors[action] || 'secondary';
    };

    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    return (
        <Modal show={show} onHide={onHide} size="xl" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:history-broken" className="me-2" />
                    Journal Entry History
                </Modal.Title>
            </Modal.Header>

            <Modal.Body>
                {/* Entry Summary */}
                <Alert variant="info" className="mb-3">
                    <div className="row">
                        <div className="col-md-3">
                            <small className="text-muted">Document No:</small>
                            <div><strong>{metadata.doc_no || 'N/A'}</strong></div>
                        </div>
                        <div className="col-md-3">
                            <small className="text-muted">Company:</small>
                            <div><strong>{metadata.company || 'N/A'}</strong></div>
                        </div>
                        <div className="col-md-3">
                            <small className="text-muted">Journal:</small>
                            <div><strong>{metadata.journal_name || 'N/A'}</strong></div>
                        </div>
                        <div className="col-md-3">
                            <small className="text-muted">Total Changes:</small>
                            <div><strong>{metadata.total_changes || 0}</strong></div>
                        </div>
                    </div>
                </Alert>

                {/* Creation Info */}
                {metadata.created_at && (
                    <div className="mb-3 p-3 bg-light rounded">
                        <h6 className="mb-2">
                            <IconifyIcon icon="solar:user-broken" className="me-2" />
                            Creation Information
                        </h6>
                        <div className="row">
                            <div className="col-md-6">
                                <small className="text-muted">Created By:</small>
                                <div>{metadata.created_by || 'N/A'}</div>
                            </div>
                            <div className="col-md-6">
                                <small className="text-muted">Created At:</small>
                                <div>{formatTimestamp(metadata.created_at)}</div>
                            </div>
                        </div>
                    </div>
                )}

                {/* History Timeline */}
                <h6 className="mb-3">
                    <IconifyIcon icon="solar:clock-circle-broken" className="me-2" />
                    Change History ({history.length})
                </h6>

                {history.length === 0 ? (
                    <Alert variant="warning" className="text-center">
                        <IconifyIcon icon="solar:inbox-broken" className="fs-1 mb-2" />
                        <p className="mb-0">No history records found</p>
                    </Alert>
                ) : (
                    <div className="table-responsive">
                        <Table hover className="mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th style={{ width: '150px' }}>Timestamp</th>
                                    <th style={{ width: '100px' }}>Action</th>
                                    <th>Performed By</th>
                                    <th>Description</th>
                                    <th style={{ width: '100px' }} className="text-center">Changes</th>
                                    <th style={{ width: '120px' }}>IP Address</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((record, index) => (
                                    <tr key={record.id || index}>
                                        <td>
                                            <small>{formatTimestamp(record.timestamp)}</small>
                                        </td>
                                        <td>
                                            <Badge bg={getActionBadge(record.action)}>
                                                {record.action_type || record.action}
                                            </Badge>
                                        </td>
                                        <td>
                                            <div>
                                                <strong>{record.performed_by}</strong>
                                            </div>
                                            <small className="text-muted">{record.user_type}</small>
                                        </td>
                                        <td>
                                            <div>{record.summary || record.description}</div>
                                            {record.changes_made && record.changes_made.length > 0 && (
                                                <details className="mt-2">
                                                    <summary className="cursor-pointer text-primary">
                                                        <small>View Changes</small>
                                                    </summary>
                                                    <div className="mt-2 p-2 bg-light rounded">
                                                        <Table size="sm" className="mb-0">
                                                            <thead>
                                                                <tr>
                                                                    <th>Field</th>
                                                                    <th>Old Value</th>
                                                                    <th>New Value</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {record.changes_made.map((change, idx) => (
                                                                    <tr key={idx}>
                                                                        <td><strong>{change.field}</strong></td>
                                                                        <td>
                                                                            <span className="text-danger">
                                                                                {change.old_value || '-'}
                                                                            </span>
                                                                        </td>
                                                                        <td>
                                                                            <span className="text-success">
                                                                                {change.new_value || '-'}
                                                                            </span>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </Table>
                                                    </div>
                                                </details>
                                            )}
                                        </td>
                                        <td className="text-center">
                                            <Badge bg="secondary">{record.changes_count || 0}</Badge>
                                        </td>
                                        <td>
                                            <small className="font-monospace">{record.ip_address || 'N/A'}</small>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                )}
            </Modal.Body>

            <Modal.Footer>
                <Button variant="secondary" onClick={onHide}>
                    Close
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default JournalHistoryModal;