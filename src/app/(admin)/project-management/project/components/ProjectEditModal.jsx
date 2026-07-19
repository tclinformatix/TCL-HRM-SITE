import { useState, useEffect } from 'react';
import { Form, Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { projectApi } from '../utils/projectApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { showToast } from '@/utils/toast';

const ProjectEditModal = ({
    show,
    onHide,
    onSave,
    submitting,
    project = null,
}) => {
    const [formData, setFormData] = useState({
        project_name: '',
        short_name: '',
        project_value: '',
        project_location: '',
        manager: '',
    });

    const [initialLabels, setInitialLabels] = useState({
        project_location: '',
        manager: '',
    });

    const companyId = project?.company?.id || project?.company || '';
    const projectTypeName = project?.project_type_name || project?.project_type?.type_name || '';
    const companyName = project?.company?.company_name || '';

    const {
        options: dropdownOptions,
        fetchers: dropdownFetchers,
    } = useDependencyDropdowns(projectApi.getUtils, {
        company: {
            value: companyId,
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

    useEffect(() => {
        if (show && project) {
            setFormData({
                project_name: project.project_name || '',
                short_name: project.short_name || '',
                project_value: project.project_value || '',
                project_location: project.project_location?.id || project.project_location || '',
                manager: project.manager?.employee_id || project.manager || '',
            });
            setInitialLabels({
                project_location: project.project_location?.location_name || '',
                manager: project.manager?.employee_full_name
                    ? `${project.manager.employee_full_name} (${project.manager.employee_id})`
                    : project.manager || '',
            });
        }
    }, [show, project]);

    const set = (key, val) => {
        setFormData(f => ({
            ...f,
            [key]: val
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.project_name.trim()) {
            showToast('Project Name is required.', 'warning');
            return;
        }
        const payload = {
            project_name: formData.project_name.trim(),
            short_name: formData.short_name?.trim() || null,
            project_value: formData.project_value ? parseFloat(formData.project_value) : null,
            project_location: formData.project_location || null,
            manager: formData.manager || null,
        };
        onSave(project.project_code, payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Project"
            size="lg"
            centered
            backdrop="static"
            onSubmit={handleSubmit}
            submitLabel="Update Project"
            submitting={submitting}
            submitDisabled={!formData.project_name.trim()}
        >
            <Row className="g-3">
                {/* Company (disabled) */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-medium text-dark">Company</Form.Label>
                        <div
                            className="p-2 px-3 rounded d-flex align-items-center"
                            style={{
                                minHeight: '38px',
                                backgroundColor: 'var(--bs-tertiary-bg, #f1f5f9)',
                                cursor: 'not-allowed',
                            }}
                        >
                            <span className="fw-semibold text-dark">
                                {companyName || '—'}
                            </span>
                        </div>
                    </Form.Group>
                </Col>

                {/* Project Type (disabled) */}
                <Col md={6}>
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
                                {projectTypeName || '—'}
                            </span>
                        </div>
                    </Form.Group>
                </Col>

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
                            placeholder={!companyId ? 'Select company first' : 'Select Location'}
                            label="Location"
                            disabled={!companyId}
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
                            placeholder={!companyId ? 'Select company first' : !formData.project_location ? 'Select location first' : 'Search manager…'}
                            label="Manager"
                            disabled={!companyId || !formData.project_location}
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            initialLabel={initialLabels.manager || undefined}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default ProjectEditModal;
