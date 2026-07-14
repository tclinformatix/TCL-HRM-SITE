import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { projectApi } from '../utils/projectApi';
import { projectTypeApi } from '../../project-types/utils/projectTypeApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import ModalFooter from '@/components/ui/ModalFooter';
import { showToast } from '@/utils/toast';

const ProjectCreateModal = ({
    show,
    onHide,
    onSave,
    submitting,
    companyId = '',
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
    const [localError, setLocalError] = useState('');

    // Inline "create project type" states
    const [showTypeCreate, setShowTypeCreate] = useState(false);
    const [newTypeName, setNewTypeName] = useState('');
    const [creatingType, setCreatingType] = useState(false);

    useEffect(() => {
        if (localError) {
            showToast(localError, 'danger');
        }
    }, [localError]);

    const [locations, setLocations] = useState([]);
    const [projectTypes, setProjectTypes] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [utilsLoading, setUtilsLoading] = useState(false);

    // Fetch dynamic list options (locations & project types) when company is selected
    useEffect(() => {
        if (!show || !formData.company) {
            setLocations([]);
            setProjectTypes([]);
            return;
        }

        let active = true;
        (async () => {
            setUtilsLoading(true);
            try {
                const res = await projectApi.getUtils({
                    company_id: formData.company,
                    location: 'true',
                    project_types: 'true',
                });
                if (!active) return;
                setLocations(res?.location?.results || res?.location || []);
                setProjectTypes(res?.project_types?.results || res?.project_types || []);
            } catch (err) {
                showToast(err.message || 'Failed to load project parameters', 'danger');
            } finally {
                if (active) setUtilsLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [show, formData.company]);

    // Fetch managers when location is selected
    useEffect(() => {
        if (!show || !formData.company || !formData.project_location) {
            setEmployees([]);
            return;
        }

        let active = true;
        (async () => {
            setUtilsLoading(true);
            try {
                const res = await projectApi.getUtils({
                    company_id: formData.company,
                    location_id: formData.project_location,
                    employee: 'true',
                });
                if (!active) return;
                setEmployees(res?.employees?.results || res?.employees || []);
            } catch (err) {
                showToast(err.message || 'Failed to load managers', 'danger');
            } finally {
                if (active) setUtilsLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [show, formData.company, formData.project_location]);

    // Reset and seed data on show
    useEffect(() => {
        if (!show) return;
        setLocalError('');
        setShowTypeCreate(false);
        setNewTypeName('');
        setFormData({
            company: companyId || '',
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
    }, [show, companyId]);

    const set = (key, val) => {
        setFormData(f => ({
            ...f,
            [key]: val 
        }));
        if (key === 'project_type' && val) {
            setLocalError('');
        }
    };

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
        if (!formData.project_type) {
            setLocalError('Project Type is required.');
            return;
        }
        const payload = {
            project_name: formData.project_name.trim(),
            short_name: formData.short_name?.trim() || null,
            project_value: formData.project_value ? parseFloat(formData.project_value) : null,
            project_location: formData.project_location || null,
            manager: formData.manager || null,
            project_type: formData.project_type,
            company: formData.company,
        };
        onSave(payload);
    };

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static" className="animate__animated animate__fadeIn">
            <Modal.Header closeButton className="border-0 pb-0">
                <Modal.Title className="fs-18 fw-semibold text-primary d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:add-circle-broken" className="fs-22" />
                    Create Project
                </Modal.Title>
            </Modal.Header>

            <Form onSubmit={handleSubmit}>
                <Modal.Body className="py-3">
                    <Row className="g-3">

                        {/* Project Name */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-medium text-dark">
                                    Project Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    value={formData.project_name}
                                    onChange={e => set('project_name', e.target.value)}
                                    placeholder="e.g. Dhaka Ring Road Phase 2"
                                    required
                                    autoFocus
                                />
                            </Form.Group>
                        </Col>

                        {/* Short Name */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-medium text-dark">Short Name</Form.Label>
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
                                <UniversalSearchableDropdown
                                    options={projectTypes}
                                    value={formData.project_type}
                                    onChange={(e, opt) => {
                                        set('project_type', e.target.value);
                                        setInitialLabels(prev => ({
                                            ...prev,
                                            project_type: opt ? opt.label : ''
                                        }));
                                    }}
                                    placeholder={!formData.company ? 'Select company first' : utilsLoading ? 'Loading...' : 'Select Project Type'}
                                    label="Project Type"
                                    required
                                    disabled={!formData.company || utilsLoading}
                                    showIcon={false}
                                    valueKey="id"
                                    labelKey="type_name"
                                    initialLabel={initialLabels.project_type || undefined}
                                />

                                {/* Inline "create project type" */}
                                {canCreateProjectType && formData.company && !showTypeCreate && (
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
                                {canCreateProjectType && showTypeCreate && (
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
                                <Form.Label className="fw-medium text-dark">Project Value</Form.Label>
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
                                    options={locations}
                                    value={formData.project_location}
                                    onChange={(e, opt) => {
                                        setFormData(prev => ({
                                            ...prev,
                                            project_location: e.target.value,
                                            manager: '',
                                        }));
                                        setInitialLabels(prev => ({
                                            ...prev,
                                            project_location: opt ? opt.label : '',
                                            manager: '',
                                        }));
                                    }}
                                    placeholder={!formData.company ? 'Select company first' : utilsLoading ? 'Loading...' : 'Select Location'}
                                    label="Location"
                                    disabled={!formData.company || utilsLoading}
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
                                    options={employees}
                                    value={formData.manager}
                                    onChange={(e, opt) => {
                                        set('manager', e.target.value);
                                        setInitialLabels(prev => ({
                                            ...prev,
                                            manager: opt ? opt.label : ''
                                        }));
                                    }}
                                    placeholder={!formData.company ? 'Select company first' : !formData.project_location ? 'Select location first' : utilsLoading ? 'Loading...' : 'Search manager…'}
                                    label="Manager"
                                    disabled={!formData.company || !formData.project_location || utilsLoading}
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
                        </small>
                    </div>
                </Modal.Body>

                <ModalFooter
                    onCancel={onHide}
                    cancelVariant="light"
                    submitLabel="Create Project"
                    submitting={submitting}
                />
            </Form>
        </Modal>
    );
};

export default ProjectCreateModal;
