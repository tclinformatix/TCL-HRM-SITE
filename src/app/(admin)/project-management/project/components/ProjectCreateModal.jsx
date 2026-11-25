import { useState, useEffect } from 'react';
import CustomerPicker from '@/components/form/CustomerPicker';
import { useSearchParams } from 'next/navigation';
import { Form, Row, Col } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { projectApi } from '../utils/projectApi';
import { projectTypeApi } from '../../project-types/utils/projectTypeApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { showToast } from '@/utils/toast';

const ProjectCreateModal = ({
    show,
    onHide,
    onSave,
    submitting,
    companyId = '',
    canCreateProjectType = false,
    initialProjectType = '',
    initialProjectTypeName = '',
    disableProjectType = false,
}) => {
    const searchParams = useSearchParams();
    const [formData, setFormData] = useState({ 
        company: '', 
        project_type: '', 
        project_name: '', 
        short_name: '', 
        project_value: '', 
        customer: '',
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

    const {
        options: dropdownOptions,
        fetchers: dropdownFetchers,
    } = useDependencyDropdowns(projectApi.getUtils, {
        company: {
            value: formData.company,
            queryParamKey: 'company_id',
        },
        location: {
            value: formData.project_location,
            dependsOn: 'company',
            apiKey: 'location',
            queryParamKey: 'location_id',
            searchParam: 'location_search',
            pageParam: 'location_page',
            valueKey: 'id',
            labelKey: 'location_name',
        },
        project_type: {
            value: formData.project_type,
            dependsOn: 'company',
            apiKey: 'project_types',
            responseKey: 'project_types',
            searchParam: 'project_types_search',
            pageParam: 'project_types_page',
            valueKey: 'id',
            labelKey: 'type_name',
        },
        employee: {
            value: formData.manager,
            dependsOn: 'location',
            apiKey: 'employee',
            responseKey: 'employees',
            searchParam: 'employee_search',
            pageParam: 'employee_page',
            valueKey: 'employee_id',
            labelKey: (e) => e.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e.employee_id,
        },
    });

    // Reset and seed data on show
    useEffect(() => {
        if (!show) return;
        setLocalError('');
        setShowTypeCreate(false);
        setNewTypeName('');

        const initialCompany = companyId || searchParams.get('company_id') || '';
        const initialLocation = searchParams.get('location_id') || '';
        const initialType = initialProjectType || searchParams.get('project_type') || '';
        const initialManager = searchParams.get('manager_id') || '';

        setFormData({
            company: initialCompany,
            project_type: initialType,
            project_name: '',
            short_name: '',
            project_value: '',
            project_location: initialLocation,
            manager: initialManager,
        });
        setInitialLabels({
            project_type: initialProjectTypeName || '',
            project_location: '',
            manager: '',
        });
    }, [show, companyId, searchParams, initialProjectType, initialProjectTypeName]);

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
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        setLocalError('');
        if (!formData.project_type) {
            setLocalError('Project Type is required.');
            return;
        }
        if (!formData.project_location) {
            setLocalError('Location is required.');
            return;
        }
        const payload = {
            project_name: formData.project_name.trim(),
            short_name: formData.short_name?.trim() || null,
            project_value: formData.project_value ? parseFloat(formData.project_value) : null,
            project_location: formData.project_location,
            manager: formData.manager || null,
            customer: formData.customer || null,
            project_type: formData.project_type,
            company: formData.company,
        };
        onSave(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Project"
            size="lg"
            centered
            backdrop="static"
            onSubmit={handleSubmit}
            submitLabel="Create Project"
            submitting={submitting}
            submitDisabled={!formData.project_name.trim() || !formData.project_type || !formData.project_location}
        >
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
                    {disableProjectType ? (
                        <Form.Group>
                            <Form.Label className="fw-medium text-dark">Project Type</Form.Label>
                            <div
                                className="p-2 px-3 rounded d-flex align-items-center"
                                style={{
                                    minHeight: '38px',
                                    backgroundColor: 'var(--bs-tertiary-bg, #f1f5f9)',
                                    cursor: 'not-allowed',
                                }}
                            >
                                <span className="fw-semibold text-dark">
                                    {initialLabels.project_type || initialProjectTypeName || '—'}
                                </span>
                            </div>
                            <Form.Text className="text-muted fs-12">
                                Project will be created under this project type.
                            </Form.Text>
                        </Form.Group>
                    ) : (
                        <Form.Group>
                            <UniversalSearchableDropdown
                                options={dropdownOptions.project_type || []}
                                fetchOptions={dropdownFetchers.project_type}
                                value={formData.project_type}
                                onChange={(e, opt) => {
                                    set('project_type', e.target.value);
                                    setInitialLabels(prev => ({
                                        ...prev,
                                        project_type: opt ? opt.label : ''
                                    }));
                                }}
                                placeholder={!formData.company ? 'Select company first' : 'Select Project Type'}
                                label="Project Type"
                                required
                                disabled={!formData.company || disableProjectType}
                                showIcon={false}
                                valueKey="value"
                                labelKey="label"
                                initialLabel={initialLabels.project_type || undefined}
                            />

                            {/* Inline "create project type" */}
                            {!disableProjectType && canCreateProjectType && formData.company && !showTypeCreate && (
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
                    )}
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

                {/* Client — blank for an internal project (own building, plant works) */}
                <Col md={6}>
                    <CustomerPicker companyId={formData.company} value={formData.customer} label="Client (Customer)"
                        placeholder="Internal project — no client" onChange={(id) => set('customer', id)} />
                </Col>

                {/* Location */}
                <Col md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            options={dropdownOptions.location || []}
                            fetchOptions={dropdownFetchers.location}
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
                            placeholder={!formData.company ? 'Select company first' : 'Select Location'}
                            label="Location"
                            required
                            disabled={!formData.company}
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            initialLabel={initialLabels.project_location || undefined}
                        />
                    </Form.Group>
                </Col>

                {/* Manager */}
                <Col md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            options={dropdownOptions.employee || []}
                            fetchOptions={dropdownFetchers.employee}
                            value={formData.manager}
                            onChange={(e, opt) => {
                                set('manager', e.target.value);
                                setInitialLabels(prev => ({
                                    ...prev,
                                    manager: opt ? opt.label : ''
                                }));
                            }}
                            placeholder={!formData.company ? 'Select company first' : !formData.project_location ? 'Select location first' : 'Search manager…'}
                            label="Manager"
                            disabled={!formData.company || !formData.project_location}
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            initialLabel={initialLabels.manager || undefined}
                        />
                    </Form.Group>
                </Col>

            </Row>

            {/* <div className="alert alert-info mb-0 mt-3 d-flex align-items-center gap-2 text-dark">
                <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18 flex-shrink-0" />
                <small>
                    <strong>Note:</strong> Project code is auto-generated by the system.
                </small>
            </div> */}
        </AppModal>
    );
};

export default ProjectCreateModal;
