import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { erpStore } from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';

// ─────────────────────────────────────────────────────────────────────────────
const BoqModal = ({
    show,
    mode,                        // 'create' | 'edit'
    item,                        // row object (edit only)
    onHide,
    onSave,
    submitting,
    error,
    companies         = [],
    preselectedCompany = '',
    statuses           = [],
    // When provided in create mode, project + project work fields are locked
    // to these values (shown as disabled text, not selectors).
    // Shape: { project_code, project_name, project_work_id, project_work_name }
    prefilledWork      = null,
}) => {
    const [formData,       setFormData]       = useState({ project: '', projectWork: '', title: '', version: 1, status: 'draft' });
    const [projects,       setProjects]       = useState([]);
    const [projectWorks,   setProjectWorks]   = useState([]);
    const [projectsLoading, setProjectsLoading] = useState(false);
    const [worksLoading,   setWorksLoading]   = useState(false);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            if (prefilledWork) {
                setFormData({
                    project:     prefilledWork.project_code     || '',
                    projectWork: prefilledWork.project_work_id  || '',
                    title: '', version: 1, status: 'draft',
                });
                setProjects([]);
                setProjectWorks([]);
            } else {
                setFormData({ project: '', projectWork: '', title: '', version: 1, status: 'draft' });
                setProjects([]);
                setProjectWorks([]);
                if (preselectedCompany) loadProjects(preselectedCompany);
            }
        } else if (mode === 'edit' && item) {
            setFormData({
                project:     item.project_code     || '',
                projectWork: item.project_work_id  || '',
                title:       item.title            || '',
                version:     item.version          ?? 1,
                status:      item.status           || 'draft',
            });
        }
    }, [show, mode, item, preselectedCompany, prefilledWork]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Load projects for a company ───────────────────────────────────────────
    const loadProjects = async (companyId) => {
        setProjectsLoading(true);
        setProjects([]);
        setProjectWorks([]);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getBoqHeaderUtils.initiate({ company_id: companyId }),
            ).unwrap();
            setProjects(data.projects || []);
        } catch {
            setProjects([]);
        } finally {
            setProjectsLoading(false);
        }
    };

    // ── Load project works for a project ──────────────────────────────────────
    const loadProjectWorks = async (companyId, projectCode) => {
        setWorksLoading(true);
        setProjectWorks([]);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getBoqHeaderUtils.initiate({
                    company_id: companyId,
                    project_code: projectCode,
                }),
            ).unwrap();
            setProjectWorks(data.project_works || []);
        } catch {
            setProjectWorks([]);
        } finally {
            setWorksLoading(false);
        }
    };

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleProjectChange = (val) => {
        set('project', val);
        set('projectWork', '');
        setProjectWorks([]);
        if (val) loadProjectWorks(preselectedCompany, val);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (mode === 'create') {
            onSave({
                project:      formData.project,
                project_work: formData.projectWork,
                title:        formData.title.trim(),
                version:      Number(formData.version),
            });
        } else {
            onSave({
                title:   formData.title.trim(),
                version: Number(formData.version),
                status:  formData.status,
            });
        }
    };

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const isEdit         = mode === 'edit';
    const isLockedCreate = mode === 'create' && !!prefilledWork;

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Create BOQ Header' },
        edit:   { icon: 'solar:pen-2-broken',       label: 'Edit BOQ Header'   },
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
                    {error && (
                        <Alert variant="danger" className="mb-3">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                        </Alert>
                    )}

                    <Row className="g-3">

                        {/* Project */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Project <span className="text-danger">*</span></Form.Label>
                                {(isEdit || isLockedCreate) ? (
                                    <Form.Control
                                        value={isLockedCreate ? (prefilledWork.project_name || '—') : (item?.project_name || '—')}
                                        disabled
                                    />
                                ) : (
                                    <Form.Select
                                        value={formData.project}
                                        onChange={e => handleProjectChange(e.target.value)}
                                        required
                                        disabled={projectsLoading}
                                    >
                                        <option value="">
                                            {projectsLoading ? 'Loading projects…' : 'Select Project'}
                                        </option>
                                        {projects.map(p => (
                                            <option key={p.project_code} value={p.project_code}>{p.project_name}</option>
                                        ))}
                                    </Form.Select>
                                )}
                                {isEdit && (
                                    <Form.Text className="text-muted">Project cannot be changed after creation.</Form.Text>
                                )}
                                {isLockedCreate && (
                                    <Form.Text className="text-muted">Pre-selected from the project work.</Form.Text>
                                )}
                                {!isEdit && !isLockedCreate && !projectsLoading && projects.length === 0 && preselectedCompany && (
                                    <Form.Text className="text-warning">No projects found for this company.</Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Project Work */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Project Work <span className="text-danger">*</span></Form.Label>
                                {(isEdit || isLockedCreate) ? (
                                    <Form.Control
                                        value={isLockedCreate ? (prefilledWork.project_work_name || '—') : (item?.project_work_name || '—')}
                                        disabled
                                    />
                                ) : (
                                    <Form.Select
                                        value={formData.projectWork}
                                        onChange={e => set('projectWork', e.target.value)}
                                        required
                                        disabled={!formData.project || worksLoading}
                                    >
                                        <option value="">
                                            {!formData.project ? 'Select project first'
                                                : worksLoading  ? 'Loading works…'
                                                :                 'Select Project Work'}
                                        </option>
                                        {projectWorks.map(w => (
                                            <option key={w.project_work_id} value={w.project_work_id}>{w.project_work_name}</option>
                                        ))}
                                    </Form.Select>
                                )}
                                {isEdit && (
                                    <Form.Text className="text-muted">Project work cannot be changed after creation.</Form.Text>
                                )}
                                {isLockedCreate && (
                                    <Form.Text className="text-muted">Pre-selected from the project work.</Form.Text>
                                )}
                                {!isEdit && !isLockedCreate && formData.project && !worksLoading && projectWorks.length === 0 && (
                                    <Form.Text className="text-warning">No project works found for this project.</Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Title */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Title <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    value={formData.title}
                                    onChange={e => set('title', e.target.value)}
                                    placeholder="e.g. Phase 1 Civil Works BOQ"
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Version */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Version <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    min={1}
                                    value={formData.version}
                                    onChange={e => set('version', e.target.value)}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Status (edit only) */}
                        {isEdit && (
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Status <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.status}
                                        onChange={e => set('status', e.target.value)}
                                        required
                                    >
                                        {statuses.map(s => (
                                            <option key={s} value={s}>
                                                {s.charAt(0).toUpperCase() + s.slice(1)}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        )}

                    </Row>

                    <Alert variant="info" className="mb-0 mt-3">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        <small>
                            <strong>Note:</strong> BOQ code is auto-generated by the system.
                            {isEdit && ' Project and project work cannot be changed after creation.'}
                        </small>
                    </Alert>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
                    <Button variant="primary" type="submit" disabled={submitting || (!isLockedCreate && (projectsLoading || worksLoading))}>
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />{isEdit ? 'Save Changes' : 'Create BOQ Header'}</>
                        }
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default BoqModal;
