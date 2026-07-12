import { useState, useEffect, useRef } from 'react';
import { Modal, Form, Alert, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { boqApi } from '../utils/boqApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';

// ── ───────────────────────────────────────────────────────────────────────────
const BoqModal = ({
    show,
    mode,                        // 'create' | 'edit'
    item,                        // row object (edit only)
    onHide,
    onSave,
    submitting,
    error,
    preselectedCompany = '',
    statuses           = [],
}) => {
    const [formData,       setFormData]       = useState({
 project: '',
projectWork: '',
title: '',
status: 'draft' 
});
    const [projects,       setProjects]       = useState([]);
    const [projectWorks,   setProjectWorks]   = useState([]);
    const [projectsLoading, setProjectsLoading] = useState(false);
    const [worksLoading,   setWorksLoading]   = useState(false);

    // Tracks the last title value we auto-filled from a selected project work,
    // so we only keep overwriting the title while the user hasn't typed their own.
    const autoFilledTitleRef = useRef('');

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        if (mode === 'create') {
            setFormData({
 project: '',
projectWork: '',
title: '',
status: 'draft' 
});
            setProjects([]);
            setProjectWorks([]);
            autoFilledTitleRef.current = '';
            if (preselectedCompany) loadProjects(preselectedCompany);
        } else if (mode === 'edit' && item) {
            setFormData({
                project:     item.project_code     || '',
                projectWork: item.project_work_id  || '',
                title:       item.title            || '',
                status:      item.status           || 'draft',
            });
        }
    }, [show, mode, item, preselectedCompany]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Load projects for a company ───────────────────────────────────────────
    const loadProjects = async (companyId) => {
        setProjectsLoading(true);
        setProjects([]);
        setProjectWorks([]);
        try {
            const data = await boqApi.getUtils({ companyId });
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
            const data = await boqApi.getUtils({
 companyId,
projectCode 
});
            setProjectWorks(data.project_works || []);
        } catch {
            setProjectWorks([]);
        } finally {
            setWorksLoading(false);
        }
    };

    const set = (key, val) => setFormData(f => ({
 ...f,
[key]: val 
}));

    const handleProjectChange = (val) => {
        setFormData(f => {
            const shouldClearTitle = !f.title || f.title === autoFilledTitleRef.current;
            return {
 ...f,
project: val,
projectWork: '',
title: shouldClearTitle ? '' : f.title 
};
        });
        autoFilledTitleRef.current = '';
        setProjectWorks([]);
        if (val) loadProjectWorks(preselectedCompany, val);
    };

    const handleWorkChange = (val) => {
        const work = projectWorks.find(w => String(w.project_work_id) === String(val));
        const workName = work?.project_work_name || '';
        setFormData(f => {
            const shouldAutoFill = !f.title || f.title === autoFilledTitleRef.current;
            return {
 ...f,
projectWork: val,
title: shouldAutoFill ? workName : f.title 
};
        });
        autoFilledTitleRef.current = workName;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (mode === 'create') {
            onSave({
                project:      formData.project,
                project_work: formData.projectWork,
                title:        formData.title.trim(),
            });
        } else {
            onSave({
                title:   formData.title.trim(),
                status:  formData.status,
            });
        }
    };

    useEffect(() => {
        if (error) window.scrollTo({
 top: 0,
behavior: 'smooth' 
});
    }, [error]);

    const isEdit = mode === 'edit';

    const TITLE = {
        create: {
 icon: 'solar:add-circle-broken',
label: 'Create BOQ Header' 
},
        edit:   {
 icon: 'solar:pen-2-broken',
label: 'Edit BOQ Header'   
},
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    const projectOptions     = useOpt(projects, 'project_code', 'project_name');
    const projectWorkOptions = useOpt(projectWorks, 'project_work_id', 'project_work_name');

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
                                {isEdit ? (
                                    <>
                                        <Form.Label>Project <span className="text-danger">*</span></Form.Label>
                                        <Form.Control value={item?.project_name || '—'} disabled />
                                        <Form.Text className="text-muted">Project cannot be changed after creation.</Form.Text>
                                    </>
                                ) : (
                                    <>
                                        <UniversalSearchableDropdown
                                            options={projectOptions}
                                            value={formData.project}
                                            onChange={e => handleProjectChange(e.target.value)}
                                            placeholder={projectsLoading ? 'Loading projects…' : 'Select Project'}
                                            label={
                                                <span>
                                                    Project <span className="text-danger">*</span>
                                                </span>
                                            }
                                            required
                                            disabled={projectsLoading}
                                            showIcon={false}
                                        />
                                        {!projectsLoading && projects.length === 0 && preselectedCompany && (
                                            <Form.Text className="text-warning">No projects found for this company.</Form.Text>
                                        )}
                                    </>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Project Work */}
                        <Col md={6}>
                            <Form.Group>
                                {isEdit ? (
                                    <>
                                        <Form.Label>Project Work <span className="text-danger">*</span></Form.Label>
                                        <Form.Control value={item?.project_work_name || '—'} disabled />
                                        <Form.Text className="text-muted">Project work cannot be changed after creation.</Form.Text>
                                    </>
                                ) : (
                                    <>
                                        <UniversalSearchableDropdown
                                            options={projectWorkOptions}
                                            value={formData.projectWork}
                                            onChange={e => handleWorkChange(e.target.value)}
                                            placeholder={
                                                !formData.project ? 'Select project first'
                                                    : worksLoading  ? 'Loading works…'
                                                    :                 'Select Project Work'
                                            }
                                            label={
                                                <span>
                                                    Project Work <span className="text-danger">*</span>
                                                </span>
                                            }
                                            required
                                            disabled={!formData.project || worksLoading}
                                            showIcon={false}
                                        />
                                        {formData.project && !worksLoading && projectWorks.length === 0 && (
                                            <Form.Text className="text-warning">No project works found for this project.</Form.Text>
                                        )}
                                    </>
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
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
                    <AppButton variant="primary" type="submit" disabled={submitting || projectsLoading || worksLoading}>
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="" />{isEdit ? 'Save Changes' : 'Create BOQ Header'}</>
                        }
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default BoqModal;
