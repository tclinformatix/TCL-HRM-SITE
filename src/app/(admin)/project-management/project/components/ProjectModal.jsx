import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { projectApi } from '../utils/projectApi';
import { projectTypeApi } from '../../project-types/utils/projectTypeApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';
import useModuleUtils from '@/hooks/useModuleUtils';
import { showToast } from '@/utils/toast';

// ─────────────────────────────────────────────────────────────────────────────
const ProjectModal = ({
    show,
    mode,                       // 'create' | 'edit'
    project,                    // row object (edit only)
    onHide,
    onSave,
    submitting,
    companies        = [],
    preselectedCompany = '',
    utilsLoading     = false,
    canCreateProjectType = false,
}) => {
    const [formData, setFormData] = useState({ 
        company: '', 
        project_type: '', 
        project_name: '', 
        short_name: '', 
        project_value: '', 
        project_location: '', 
        manager: '' 
    });
    const [initialLabels, setInitialLabels] = useState({
        project_type: '',
        project_location: '',
        manager: '',
    });
    const [localError,    setLocalError]    = useState('');
    const [detailLoading, setDetailLoading]     = useState(false);

    // ── Inline "create project type" (create mode only) ─────────────────────────
    const [showTypeCreate,    setShowTypeCreate]    = useState(false);
    const [newTypeName,       setNewTypeName]       = useState('');
    const [creatingType,      setCreatingType]      = useState(false);

    // ── Toast Errors ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (localError) {
            showToast(localError, 'danger');
        }
    }, [localError]);

    // ── Fetch dynamic lists via useModuleUtils ───────────────────────────────
    const {
        fetchLocation,
        fetchProject_types: fetchProjectTypes,
        fetchEmployees: fetchManagers,
    } = useModuleUtils(
        projectApi.getUtils,
        {
            location: {
                paginated: true,
                default: [],
                deps: [formData.company],
                singularKey: 'location',
                searchParam: 'location_search',
            },
            project_types: {
                paginated: true,
                default: [],
                deps: [formData.company],
                singularKey: 'project_types',
                searchParam: 'project_types_search',
            },
            employees: {
                paginated: true,
                default: [],
                deps: [formData.company, formData.project_location],
                singularKey: 'employee',
                searchParam: 'employee_search',
                extraParams: () => ({
                    location_id: formData.project_location || undefined,
                })
            },
        },
        {
            companyId: formData.company,
            useParamsObject: true,
            skipMount: true,
        }
    );

    // ── Seed on open ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;
        setLocalError('');
        setShowTypeCreate(false);
        setNewTypeName('');

        if (mode === 'create') {
            const co = preselectedCompany || '';
            setFormData({
                company: co,
                project_type: '',
                project_name: '',
                short_name: '',
                project_value: '',
                project_location: '',
                manager: '',
            });
            setInitialLabels({
                project_type: '',
                project_location: '',
                manager: '',
            });
        } else if (mode === 'edit' && project) {
            (async () => {
                setDetailLoading(true);
                try {
                    const detail = await projectApi.getById(project.project_code);
                    const companyId = detail.project_type?.company?.id || preselectedCompany || '';
                    const locationId = detail.project_location?.id || '';
                    const mgr = detail.manager;
                    const managerId = mgr?.employee_id || '';

                    setFormData({
                        company: companyId,
                        project_type: detail.project_type?.id || '',
                        project_name: detail.project_name || '',
                        short_name: detail.short_name || '',
                        project_value: detail.project_value || '',
                        project_location: locationId,
                        manager: managerId,
                    });

                    setInitialLabels({
                        project_type: detail.project_type?.type_name || '',
                        project_location: detail.project_location?.location_name || '',
                        manager: mgr && mgr.employee_id
                            ? (mgr.employee_full_name ? `${mgr.employee_full_name} (${mgr.employee_id})` : String(mgr.employee_id))
                            : '',
                    });
                } catch (err) {
                    console.error("Failed to load project detail:", err);
                } finally {
                    setDetailLoading(false);
                }
            })();
        }
    }, [show, mode, project, preselectedCompany]); // eslint-disable-line react-hooks/exhaustive-deps

    const set = (key, val) => {
        setFormData(f => ({
 ...f,
[key]: val 
}));
        if (key === 'project_type' && val) {
            setLocalError('');
        }
    };

    const handleCompanyChange = (val) => {
        set('company', val);
        set('project_type', '');
        set('project_location', '');
        set('manager', '');
        setInitialLabels({
            project_type: '',
            project_location: '',
            manager: '',
        });
        setLocalError('');
        setShowTypeCreate(false);
        setNewTypeName('');
    };

    // ── Inline create a new project type for the selected company ────────────────
    const handleCreateType = async () => {
        const name = newTypeName.trim();
        if (!formData.company || name.length < 2) return;
        setCreatingType(true);
        try {
            const res = await projectTypeApi.create({
 company: formData.company,
type_name: name 
});
            const created = res?.data ?? res;
            set('project_type', created.id);
            setInitialLabels(prev => ({
                ...prev,
                project_type: created.type_name || name,
            }));
            setShowTypeCreate(false);
            setNewTypeName('');
            showToast('Project type created', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to create project type.', 'danger');
        } finally {
            setCreatingType(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setLocalError('');
        if (mode === 'create' && !formData.project_type) {
            setLocalError('Project Type is required.');
            return;
        }
        const payload = {
            project_name: formData.project_name.trim(),
            short_name: formData.short_name?.trim() || null,
            project_value: formData.project_value ? parseFloat(formData.project_value) : null,
            project_location: formData.project_location || null,
            manager: formData.manager || null,
        };
        if (mode === 'create') {
            payload.project_type = formData.project_type;
        }
        onSave(payload);
    };

    useEffect(() => {
        if (localError) window.scrollTo({
 top: 0,
behavior: 'smooth' 
});
    }, [localError]);

    const isEdit = mode === 'edit';

    const TITLE = {
        create: {
 icon: 'solar:add-circle-broken',
label: 'Create Project' 
},
        edit:   {
 icon: 'solar:pen-2-broken',
label: 'Edit Project'   
},
    };
    const { icon, label } = TITLE[mode] ?? TITLE.create;

    const companyOptions = useOpt(companies, 'id', 'company_name');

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
                    {(utilsLoading || detailLoading) && (
                        <div className="d-flex align-items-center justify-content-center gap-2 mb-3 text-info py-2">
                            <IconifyIcon icon="solar:refresh-broken" className="spinner-border spinner-border-sm border-0 me-1" />
                            <span>Loading data…</span>
                        </div>
                    )}

                    <Row className="g-3">

                        {/* Company */}
                        <Col md={12}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    options={companyOptions}
                                    value={formData.company}
                                    onChange={e => handleCompanyChange(e.target.value)}
                                    placeholder="Select Company"
                                    label={
                                        <span>
                                            Company <span className="text-danger">*</span>
                                        </span>
                                    }
                                    required
                                    disabled={isEdit || companies.length <= 1}
                                    showIcon={false}
                                />
                                {isEdit && (
                                    <Form.Text className="text-muted">Company cannot be changed after creation.</Form.Text>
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

                        {/* Short Name */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Short Name</Form.Label>
                                <Form.Control
                                    value={formData.short_name}
                                    onChange={e => set('short_name', e.target.value)}
                                    placeholder="e.g. DRR-P2"
                                    maxLength={50}
                                />
                            </Form.Group>
                        </Col>

                        {/* Project Type */}
                        <Col md={6}>
                            <Form.Group>
                                {isEdit ? (
                                    <>
                                        <Form.Label>Project Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Control value={project?.project_type_name || project?.project_type?.type_name || '—'} disabled />
                                    </>
                                ) : (
                                    <UniversalSearchableDropdown
                                        fetchOptions={fetchProjectTypes}
                                        value={formData.project_type}
                                        onChange={(e, opt) => {
                                            set('project_type', e.target.value);
                                            setInitialLabels(prev => ({
                                                ...prev,
                                                project_type: opt ? opt.label : ''
                                            }));
                                        }}
                                        placeholder={!formData.company ? 'Select company first' : 'Select Project Type'}
                                        label={
                                            <span>
                                                Project Type <span className="text-danger">*</span>
                                            </span>
                                        }
                                        required
                                        disabled={!formData.company}
                                        showIcon={false}
                                        valueKey="id"
                                        labelKey="type_name"
                                        initialLabel={initialLabels.project_type || undefined}
                                    />
                                )}
                                {isEdit && (
                                    <Form.Text className="text-muted">Project type cannot be changed after creation.</Form.Text>
                                )}

                                {/* Inline "create project type" (permission-gated) */}
                                {!isEdit && canCreateProjectType && formData.company && !showTypeCreate && (
                                    <AppButton
                                        variant="link"
                                        size="sm"
                                        className="p-0 mt-1 text-decoration-none"
                                        type="button"
                                        onClick={() => setShowTypeCreate(true)}
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Add new project type
                                    </AppButton>
                                )}
                                {!isEdit && canCreateProjectType && showTypeCreate && (
                                    <div className="d-flex align-items-start gap-2 mt-2">
                                        <Form.Control
                                            size="sm"
                                            autoFocus
                                            value={newTypeName}
                                            onChange={e => setNewTypeName(e.target.value)}
                                            onKeyDown={e => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleCreateType();
                                                }
                                            }}
                                            placeholder="New type name (e.g. Residential)"
                                            disabled={creatingType}
                                        />
                                        <AppButton
                                            variant="primary"
                                            size="sm"
                                            type="button"
                                            className="flex-shrink-0"
                                            onClick={handleCreateType}
                                            disabled={creatingType || newTypeName.trim().length < 2}
                                        >
                                            {creatingType
                                                ? <IconifyIcon icon="solar:refresh-broken" className="spinner-border spinner-border-sm border-0" />
                                                : 'Create'}
                                        </AppButton>
                                        <AppButton
                                            variant="secondary"
                                            size="sm"
                                            type="button"
                                            className="flex-shrink-0"
                                            onClick={() => { setShowTypeCreate(false); setNewTypeName(''); }}
                                            disabled={creatingType}
                                        >
                                            Cancel
                                        </AppButton>
                                    </div>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Project Value */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Project Value</Form.Label>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    value={formData.project_value}
                                    onChange={e => set('project_value', e.target.value)}
                                    placeholder="e.g. 5000000.00"
                                />
                            </Form.Group>
                        </Col>

                        {/* Location */}
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    fetchOptions={fetchLocation}
                                    value={formData.project_location}
                                    onChange={(e, opt) => {
                                        set('project_location', e.target.value);
                                        setInitialLabels(prev => ({
                                            ...prev,
                                            project_location: opt ? opt.label : ''
                                        }));
                                    }}
                                    placeholder={!formData.company ? 'Select company first' : 'Select Location'}
                                    label="Location"
                                    disabled={!formData.company || detailLoading}
                                    showIcon={false}
                                    valueKey="id"
                                    labelKey="location_name"
                                    initialLabel={initialLabels.project_location || undefined}
                                />
                            </Form.Group>
                        </Col>

                        {/* Manager */}
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    fetchOptions={fetchManagers}
                                    value={formData.manager}
                                    onChange={(e, opt) => {
                                        set('manager', e.target.value);
                                        setInitialLabels(prev => ({
                                            ...prev,
                                            manager: opt ? opt.label : ''
                                        }));
                                    }}
                                    placeholder={!formData.company ? 'Select company first' : 'Search manager…'}
                                    label="Manager"
                                    disabled={!formData.company || detailLoading}
                                    showIcon={false}
                                    valueKey="employee_id"
                                    labelKey="{employee_full_name} ({employee_id})"
                                    initialLabel={initialLabels.manager || undefined}
                                />
                            </Form.Group>
                        </Col>

                    </Row>

                    <div className="alert alert-info mb-0 mt-3 d-flex align-items-center gap-2 text-dark">
                        <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18 flex-shrink-0" />
                        <small>
                            <strong>Note:</strong> Project code is auto-generated by the system.
                            {isEdit && ' Only the project name, short name, project value, location, and manager can be updated.'}
                        </small>
                    </div>
                </Modal.Body>

                <Modal.Footer>
                    <AppButton variant="secondary" onClick={onHide} disabled={submitting}>Cancel</AppButton>
                    <AppButton variant="primary" type="submit" disabled={submitting || utilsLoading || detailLoading}>
                        {submitting
                            ? <><IconifyIcon icon="solar:refresh-broken" className="" />Saving…</>
                            : <><IconifyIcon icon="solar:diskette-broken" className="" />{isEdit ? 'Save Changes' : 'Create Project'}</>
                        }
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ProjectModal;