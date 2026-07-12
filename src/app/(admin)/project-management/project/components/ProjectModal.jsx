import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { projectApi } from '../utils/projectApi';
import { projectTypeApi } from '../../project-types/utils/projectTypeApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';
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
    const [formData,      setFormData]      = useState({
 company: '',
project_type: '',
project_name: '',
short_name: '',
project_value: '',
project_location: '',
manager: '' 
});
    const [projectTypes,  setProjectTypes]  = useState([]);
    const [locations,     setLocations]     = useState([]);
    const [managers,      setManagers]      = useState([]);
    const [selectedManagerOpt, setSelectedManagerOpt] = useState(null);
    const [localError,    setLocalError]    = useState('');

    const managerSearchTimer = useRef(null);

    const [typesLoading,      setTypesLoading]      = useState(false);
    const [locationsLoading,  setLocationsLoading]  = useState(false);
    const [managersLoading,   setManagersLoading]   = useState(false);
    const [detailLoading,     setDetailLoading]     = useState(false);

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

    // ── Load company data (types & locations) ────────────────────────────────
    const loadCompanyData = async (companyId) => {
        setTypesLoading(true);
        setLocationsLoading(true);
        setProjectTypes([]);
        setLocations([]);
        try {
            const data = await projectApi.getUtils({ companyId });
            setProjectTypes(data.project_types || []);
            setLocations(data.location || []);
        } catch {
            setProjectTypes([]);
            setLocations([]);
        } finally {
            setTypesLoading(false);
            setLocationsLoading(false);
        }
    };

    // ── On-demand manager search (company-scoped, fuzzy on the backend) ───────
    const doManagerSearch = useCallback(async (companyId, term) => {
        if (!companyId) {
            setManagers([]);
            return;
        }
        setManagersLoading(true);
        try {
            const data = await projectApi.searchEmployees(companyId, term);
            setManagers(Array.isArray(data) ? data : (data?.employees || []));
        } catch {
            setManagers([]);
        } finally {
            setManagersLoading(false);
        }
    }, []);

    const handleManagerSearch = useCallback((term) => {
        if (managerSearchTimer.current) clearTimeout(managerSearchTimer.current);
        const companyId = formData.company;
        managerSearchTimer.current = setTimeout(() => doManagerSearch(companyId, term), 300);
    }, [doManagerSearch, formData.company]);

    useEffect(() => () => managerSearchTimer.current && clearTimeout(managerSearchTimer.current), []);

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
            setProjectTypes([]);
            setLocations([]);
            setManagers([]);
            setSelectedManagerOpt(null);
            if (co) {
                loadCompanyData(co);
            }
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

                    // Seed the assigned manager as a selectable option so it always
                    // displays, even before the user searches for others.
                    setManagers([]);
                    setSelectedManagerOpt(
                        mgr && mgr.employee_id
                            ? {
 value: mgr.employee_id,
label: mgr.employee_full_name ? `${mgr.employee_full_name} (${mgr.employee_id})` : String(mgr.employee_id) 
}
                            : null
                    );

                    if (companyId) {
                        setTypesLoading(true);
                        setLocationsLoading(true);
                        try {
                            const data = await projectApi.getUtils({ companyId });
                            setProjectTypes(data.project_types || []);
                            setLocations(data.location || []);
                        } finally {
                            setTypesLoading(false);
                            setLocationsLoading(false);
                        }
                    }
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
        setProjectTypes([]);
        setLocations([]);
        setManagers([]);
        setSelectedManagerOpt(null);
        setLocalError('');
        setShowTypeCreate(false);
        setNewTypeName('');
        if (val) loadCompanyData(val);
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
            const option = {
 id: created.id,
type_name: created.type_name || name 
};
            setProjectTypes(prev => [...prev, option]);
            set('project_type', option.id);
            setShowTypeCreate(false);
            setNewTypeName('');
            showToast('Project type created', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to create project type.', 'danger');
        } finally {
            setCreatingType(false);
        }
    };

    const handleLocationChange = (val) => {
        // Manager is company-scoped and search-driven now, so it no longer
        // depends on the selected location.
        set('project_location', val);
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

    const companyOptions     = useOpt(companies,    'id', 'company_name');
    const projectTypeOptions = useOpt(projectTypes, 'id', 'type_name');
    const locationOptions    = useOpt(locations,    'id', 'location_name');
    const managerOptions = useMemo(() => {
        const base = managers.map(e => ({
            value: e.employee_id,
            label: e.employee_id ? `${e.employee_full_name} (${e.employee_id})` : e.employee_full_name,
        }));
        if (!selectedManagerOpt) return base;
        return base.some(o => String(o.value) === String(selectedManagerOpt.value))
            ? base
            : [selectedManagerOpt, ...base];
    }, [managers, selectedManagerOpt]);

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
                                    <Form.Text className="text-warning d-block">No project types found for this company.</Form.Text>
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
                                    options={locationOptions}
                                    value={formData.project_location}
                                    onChange={e => handleLocationChange(e.target.value)}
                                    placeholder={!formData.company ? 'Select company first' : locationsLoading ? 'Loading locations…' : 'Select Location'}
                                    label="Location"
                                    disabled={!formData.company || locationsLoading || detailLoading}
                                    showIcon={false}
                                />
                            </Form.Group>
                        </Col>

                        {/* Manager */}
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    options={managerOptions}
                                    value={formData.manager}
                                    onChange={(e, opt) => {
                                        const v = e.target.value;
                                        set('manager', v);
                                        setSelectedManagerOpt(v ? (opt || selectedManagerOpt) : null);
                                    }}
                                    placeholder={!formData.company ? 'Select company first' : 'Search manager…'}
                                    emptyPlaceholder="Type to search employees…"
                                    label="Manager"
                                    serverSearch
                                    onSearchChange={handleManagerSearch}
                                    loading={managersLoading}
                                    disabled={!formData.company || detailLoading}
                                    showIcon={false}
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
                    <AppButton variant="primary" type="submit" disabled={submitting || utilsLoading || typesLoading || locationsLoading || managersLoading || detailLoading}>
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