import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { projectApi } from '@/utils/projectManagementApi';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';

// ─────────────────────────────────────────────────────────────────────────────
const ProjectModal = ({
    show,
    mode,                       // 'create' | 'edit'
    project,                    // row object (edit only)
    onHide,
    onSave,
    submitting,
    error,
    companies        = [],
    preselectedCompany = '',
    utilsLoading     = false,
}) => {
    const [formData,      setFormData]      = useState({ company: '', project_type: '', project_name: '' });
    const [projectTypes,  setProjectTypes]  = useState([]);
    const [typesLoading,  setTypesLoading]  = useState(false);

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            const co = preselectedCompany || '';
            setFormData({ company: co, project_type: '', project_name: '' });
            if (co) loadProjectTypes(co);
            else    setProjectTypes([]);
        } else if (mode === 'edit' && project) {
            setFormData({
                company:      project.company      || preselectedCompany || '',
                project_type: '',
                project_name: project.project_name || '',
            });
            // No need to load types — edit mode shows project_type_name as plain text
        }
    }, [show, mode, project, preselectedCompany]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Load project types for a company ──────────────────────────────────────
    const loadProjectTypes = async (companyId) => {
        setTypesLoading(true);
        setProjectTypes([]);
        try {
            const data = await projectApi.getUtils({ companyId });
            setProjectTypes(data.project_types || []);
        } catch {
            setProjectTypes([]);
        } finally {
            setTypesLoading(false);
        }
    };

    const set = (key, val) => setFormData(f => ({ ...f, [key]: val }));

    const handleCompanyChange = (val) => {
        set('company', val);
        set('project_type', '');
        setProjectTypes([]);
        if (val) loadProjectTypes(val);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (mode === 'create') {
            onSave({ project_type: formData.project_type, project_name: formData.project_name.trim() });
        } else {
            onSave({ project_name: formData.project_name.trim() });
        }
    };

    useEffect(() => {
        if (error) window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [error]);

    const isEdit = mode === 'edit';

    const TITLE = {
        create: { icon: 'solar:add-circle-broken', label: 'Create Project' },
        edit:   { icon: 'solar:pen-2-broken',       label: 'Edit Project'   },
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    const projectTypeOptions = useOpt(projectTypes, 'id', 'type_name');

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
                    {utilsLoading && (
                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />Loading data…
                        </Alert>
                    )}

                    <Row className="g-3">

                        {/* Company */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.company}
                                    onChange={e => handleCompanyChange(e.target.value)}
                                    required
                                    disabled={isEdit || utilsLoading}
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(c => (
                                        <option key={c.id} value={c.id}>{c.company_name}</option>
                                    ))}
                                </Form.Select>
                                {isEdit && (
                                    <Form.Text className="text-muted">Company cannot be changed after creation.</Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Project Type */}
                        <Col md={6}>
                            <Form.Group>
                                {isEdit ? (
                                    <>
                                        <Form.Label>Project Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Control value={project?.project_type_name || '—'} disabled />
                                    </>
                                ) : (
                                    <UniversalSearchableDropdown
                                        options={projectTypeOptions}
                                        value={formData.project_type}
                                        onChange={e => set('project_type', e.target.value)}
                                        placeholder={!formData.company ? 'Select company first' : typesLoading ? 'Loading types…' : 'Select Project Type'}
                                        label={
                                            <span>
                                                Project Type <span className="text-danger">*</span>
                                            </span>
                                        }
                                        required
                                        disabled={!formData.company || typesLoading}
                                        showIcon={false}
                                    />
                                )}
                                {isEdit && (
                                    <Form.Text className="text-muted">Project type cannot be changed after creation.</Form.Text>
                                )}
                                {!isEdit && formData.company && !typesLoading && projectTypes.length === 0 && (
                                    <Form.Text className="text-warning">No project types found for this company.</Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Project Name */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Project Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    value={formData.project_name}
                                    onChange={e => set('project_name', e.target.value)}
                                    placeholder="e.g. Dhaka Ring Road Phase 2"
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Location — reserved for future development */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>
                                    Location
                                    <span className="text-muted ms-1" style={{ fontSize: '0.78rem' }}>(coming soon)</span>
                                </Form.Label>
                                <Form.Select disabled>
                                    <option value="">Not available yet</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {/* Manager — reserved for future development */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>
                                    Manager
                                    <span className="text-muted ms-1" style={{ fontSize: '0.78rem' }}>(coming soon)</span>
                                </Form.Label>
                                <Form.Select disabled>
                                    <option value="">Not available yet</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>

                    </Row>

                    <Alert variant="info" className="mb-0 mt-3">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        <small>
                            <strong>Note:</strong> Project code is auto-generated by the system.
                            {isEdit && ' Only the project name can be updated.'}
                        </small>
                    </Alert>
                </Modal.Body>

                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
                    <Button variant="primary" type="submit" disabled={submitting || utilsLoading || typesLoading}>
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />{isEdit ? 'Save Changes' : 'Create Project'}</>
                        }
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ProjectModal;