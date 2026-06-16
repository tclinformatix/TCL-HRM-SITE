import { useState, useEffect } from 'react';
import { Modal, Form, Alert, Row, Col, Badge } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

// ─── Status options (reused from WorksSection) ────────────────────────────────
const STATUS_OPTIONS = [
    { value: 'pending',     label: 'Pending'     },
    { value: 'planned',     label: 'Planned'     },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'paused',      label: 'Paused'      },
    { value: 'delayed',     label: 'Delayed'     },
    { value: 'cancelled',   label: 'Cancelled'   },
    { value: 'completed',   label: 'Completed'   },
    { value: 'closed',      label: 'Closed'      },
];

const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
};

// ─────────────────────────────────────────────────────────────────────────────
const WorkModal = ({
    show,
    mode,               // 'create' | 'edit'
    work,               // row object (edit only)
    projectCode,        // e.g. "SAM-494" — passed from parent
    projectName,        // display only — shown in disabled field
    onHide,
    onSave,
    submitting,
    error,
}) => {

    const [formData, setFormData] = useState({ project_work_name: '', status: 'pending', expected_delivery_date: '' });

    // ── Seed form on open ─────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData({ project_work_name: '', status: 'pending', expected_delivery_date: '' });
        } else if (mode === 'edit' && work) {
            setFormData({
                project_work_name: work.project_work_name || '',
                status:            work.project_work_status || 'pending',
                expected_delivery_date: work.expected_delivery_date || '',
            });
        }
    }, [show, mode, work]);

    // ── Scroll to error ───────────────────────────────────────────────────────
    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    // ── Helpers ───────────────────────────────────────────────────────────────
    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleSubmit = (e) => {
        e.preventDefault();
        if (mode === 'create') {
            // POST: { project, project_work_name, expected_delivery_date }
            onSave({
                payload:       { 
                    project: projectCode, 
                    project_work_name: formData.project_work_name.trim(),
                    expected_delivery_date: formData.expected_delivery_date || null
                }
            });
        } else {
            // PATCH: { project_work_name, expected_delivery_date, project_work_status }
            onSave({
                payload:       { 
                    project_work_name: formData.project_work_name.trim(),
                    expected_delivery_date: formData.expected_delivery_date || null,
                    project_work_status: formData.status
                }
            });
        }
    };
    const isEdit = mode === 'edit';

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Add Work'  },
        edit:   { icon: 'solar:pen-2-broken',       label: 'Edit Work' },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{label}
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body>

                    {/* ── Error ─────────────────────────────────── */}
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                        </Alert>
                    )}

                    <Row className="g-3">

                        {/* Project (display only) */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Project</Form.Label>
                                <div className="form-control bg-light d-flex align-items-center gap-2" style={{ minHeight: '38.2px', cursor: 'not-allowed' }}>
                                    {projectCode ? (
                                        <Badge bg="primary" className="bg-opacity-10 text-primary fw-semibold font-monospace px-2 py-1">
                                            {projectCode}
                                        </Badge>
                                    ) : (
                                        <span className="text-muted">—</span>
                                    )}
                                    {projectCode && projectName && (
                                        <span className="text-muted">—</span>
                                    )}
                                    {projectName && (
                                        <span className="text-dark fw-medium">
                                            {projectName}
                                        </span>
                                    )}
                                </div>
                                <Form.Text className="text-muted">
                                    Work will be added under this project.
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        {/* Work Name */}
                        <Col md={isEdit ? 4 : 6}>
                            <Form.Group>
                                <Form.Label>
                                    Work Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    value={formData.project_work_name}
                                    onChange={e => set('project_work_name', e.target.value)}
                                    placeholder="e.g. Foundation Work Phase 1"
                                    required
                                    autoFocus
                                />
                            </Form.Group>
                        </Col>

                        {/* Expected Delivery Date */}
                        <Col md={isEdit ? 4 : 6}>
                            <Form.Group>
                                <Form.Label>Expected Delivery Date</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={formData.expected_delivery_date}
                                    onChange={e => set('expected_delivery_date', e.target.value)}
                                    min={getTodayString()}
                                />
                            </Form.Group>
                        </Col>

                        {/* Status — edit only */}
                        {isEdit && (
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>
                                        Status <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Select
                                        value={formData.status}
                                        onChange={e => set('status', e.target.value)}
                                        required
                                    >
                                        {STATUS_OPTIONS.map(s => (
                                            <option key={s.value} value={s.value}>{s.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        )}

                    </Row>

                    {/* ── Info note ─────────────────────────────── */}
                    <Alert variant="info" className="mb-0 mt-3">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        <small>
                            <strong>Note:</strong> Work ID is auto-generated by the system.
                            {isEdit && ' You can update the work name and status.'}
                        </small>
                    </Alert>

                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary" type="submit"
                        disabled={submitting || !formData.project_work_name.trim()}
                    >
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />{isEdit ? 'Save Changes' : 'Add Work'}</>
                        }
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default WorkModal;