import { useState, useEffect, useCallback } from 'react';
import { Modal, Form, Alert, Row, Col, Badge, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { projectWorkApi } from '../../utils/projectWorkApi';

const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
};

const EMPTY_UTILS = { statusOptions: [], companies: [], projects: [], projectWorks: [] };

// ─────────────────────────────────────────────────────────────────────────────
const WorkModal = ({
    show,
    mode,               // 'create' | 'edit'
    work,               // row object (edit only)
    projectCode,        // if provided, project is fixed; if omitted, show project dropdown
    projectName,        // display only — shown in disabled field when projectCode is fixed
    companyId,          // always provided by parent; never shown as a UI selector
    onHide,
    onSave,
    submitting,
    error,
}) => {

    const isProjectFixed = Boolean(projectCode);

    const [formData, setFormData] = useState({
        project_work_name: '',
        status: 'pending',
        expected_delivery_date: '',
        parent_work: '',
        project_code: projectCode || '',
    });

    const [utils, setUtils] = useState(EMPTY_UTILS);
    const [utilsLoading, setUtilsLoading] = useState(false);

    // Effective project selection — prefer fixed prop, fall back to form state
    const effectiveProjectCode = projectCode || formData.project_code;

    // ── Fetch utils ───────────────────────────────────────────────────────────
    const fetchUtils = useCallback(async (cId, pCode) => {
        setUtilsLoading(true);
        try {
            const data = await projectWorkApi.getUtils({
                companyId: cId || undefined,
                projectCode: pCode || undefined,
            });
            setUtils({
                statusOptions: data.project_work_status
                    ? Object.entries(data.project_work_status).map(([value, label]) => ({ value, label }))
                    : [],
                companies: data.companies || [],
                projects: data.projects || [],
                projectWorks: data.project_works || [],
            });
        } catch {
            // silently fail — dropdowns stay empty
        } finally {
            setUtilsLoading(false);
        }
    }, []);

    // ── Seed form on open ─────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData({
                project_work_name: '',
                status: 'pending',
                expected_delivery_date: '',
                parent_work: '',
                project_code: projectCode || '',
            });
        } else if (mode === 'edit' && work) {
            setFormData({
                project_work_name: work.project_work_name || '',
                status: work.project_work_status || 'pending',
                expected_delivery_date: work.expected_delivery_date || '',
                parent_work: work.parent_work || '',
                project_code: projectCode || work.project_code || '',
            });
        }

        fetchUtils(companyId || '', projectCode || work?.project_code || '');
    }, [show, mode, work]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Scroll to error ───────────────────────────────────────────────────────
    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    // ── Helpers ───────────────────────────────────────────────────────────────
    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleProjectChange = (e) => {
        const pCode = e.target.value;
        setFormData(f => ({ ...f, project_code: pCode, parent_work: '' }));
        setUtils(u => ({ ...u, projectWorks: [] }));
        if (pCode && companyId) fetchUtils(companyId, pCode);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const parentWork = formData.parent_work || undefined;
        if (mode === 'create') {
            onSave({
                payload: {
                    project: effectiveProjectCode,
                    project_work_name: formData.project_work_name.trim(),
                    expected_delivery_date: formData.expected_delivery_date || null,
                    ...(parentWork ? { parent_work: parentWork } : {}),
                }
            });
        } else {
            onSave({
                payload: {
                    project_work_name: formData.project_work_name.trim(),
                    expected_delivery_date: formData.expected_delivery_date || null,
                    project_work_status: formData.status,
                    ...(parentWork ? { parent_work: parentWork } : {}),
                }
            });
        }
    };

    const isEdit = mode === 'edit';

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Add Work' },
        edit: { icon: 'solar:pen-2-broken', label: 'Edit Work' },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    const canSubmit = !submitting && formData.project_work_name.trim() && effectiveProjectCode;

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon={icon} className="me-2" />{label}
                    {utilsLoading && <Spinner size="sm" className="ms-2" />}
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

                        {/* Project — fixed (disabled display) or dropdown */}
                        <Col md={12}>
                            {isProjectFixed ? (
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
                                        {projectCode && projectName && <span className="text-muted">—</span>}
                                        {projectName && <span className="text-dark fw-medium">{projectName}</span>}
                                    </div>
                                    <Form.Text className="text-muted">Work will be added under this project.</Form.Text>
                                </Form.Group>
                            ) : (
                                <UniversalSearchableDropdown
                                    label="Project"
                                    required
                                    options={utils.projects.map(p => ({ value: p.project_code, label: `${p.project_name} (${p.project_code})` }))}
                                    value={formData.project_code}
                                    onChange={handleProjectChange}
                                    placeholder="Select project…"
                                    disabled={utilsLoading || !companyId}
                                    loading={utilsLoading}
                                    showIcon={false}
                                />
                            )}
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
                                        disabled={utilsLoading}
                                    >
                                        {utils.statusOptions.map(s => (
                                            <option key={s.value} value={s.value}>{s.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        )}

                        {/* Parent Work */}
                        <Col md={12}>
                            <UniversalSearchableDropdown
                                label="Parent Work"
                                options={utils.projectWorks.map(w => ({ value: w.project_work_id, label: `${w.project_work_name} (${w.project_work_id})` }))}
                                value={formData.parent_work}
                                onChange={e => set('parent_work', e.target.value)}
                                placeholder="None (optional)"
                                disabled={utilsLoading || !effectiveProjectCode}
                                loading={utilsLoading}
                                showIcon={false}
                                emptyPlaceholder={!effectiveProjectCode ? 'Select a project first' : 'No works found'}
                            />
                        </Col>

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
                        disabled={!canSubmit}
                    >
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="" />{isEdit ? 'Save Changes' : 'Add Work'}</>
                        }
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default WorkModal;
