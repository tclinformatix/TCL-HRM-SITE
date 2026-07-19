'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { projectWorkApi } from '../utils/projectWorkApi';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
};

const CreateWorkModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    preselectedProject = '',
    preselectedProjectName = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        project: '',
        name: '',
        expected_delivery_date: '',
        parent_work: '',
    });

    const isProjectFixed = Boolean(preselectedProject);

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                project: preselectedProject || '',
                name: '',
                expected_delivery_date: '',
                parent_work: '',
            });
        }
    }, [show, preselectedCompany, preselectedProject]);

    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project_code',
            responseKey: 'projects',
            searchParam: 'projects_search',
            pageParam: 'projects_page',
            label: 'Project',
            valueKey: 'project_code',
            labelKey: (p) => (p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || ''),
        },
        parent_work: {
            dependsOn: 'project',
            apiKey: 'project_work',
            queryParamKey: 'parent_work',
            responseKey: 'project_works',
            searchParam: 'project_works_search',
            pageParam: 'project_works_page',
            label: 'Parent Work',
            valueKey: 'project_work_id',
            labelKey: (w) => (w.project_work_name ? `${w.project_work_name} (${w.project_work_id})` : w.project_work_id || ''),
        },
    }), []);

    const { fields } = useDependencyDropdowns(
        projectWorkApi.getUtils,
        {
            company: {
                value: formData.company,
                queryParamKey: 'company_id',
            },
            project: {
                ...dropdownFields.project,
                value: isProjectFixed ? preselectedProject : formData.project,
            },
            parent_work: dropdownFields.parent_work,
        },
        {
            autoFetch: show && !!formData.company,
            syncToUrl: false,
        }
    );

    const projectField = fields.find((f) => f.queryParamKey === 'project_code');
    const parentWorkField = fields.find((f) => f.queryParamKey === 'parent_work');

    const handleChange = (key, value) => {
        setFormData((prev) => {
            const updated = {
                ...prev,
                [key]: value,
            };
            if (key === 'company') {
                updated.project = '';
                updated.parent_work = '';
            } else if (key === 'project') {
                updated.parent_work = '';
            }
            return updated;
        });
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        const effectiveProject = isProjectFixed ? preselectedProject : formData.project;
        if (!formData.name.trim() || !effectiveProject) {
            return;
        }

        const parentWork = formData.parent_work || undefined;
        onSubmit({
            project: effectiveProject,
            project_work_name: formData.name.trim(),
            expected_delivery_date: formData.expected_delivery_date || null,
            ...(parentWork ? { parent_work: parentWork } : {}),
        });
    };

    const effectiveProject = isProjectFixed ? preselectedProject : formData.project;
    const canSubmit = !submitting && Boolean(formData.name.trim()) && Boolean(effectiveProject);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Add Work"
            size="lg"
            centered
            onSubmit={handleSubmit}
            submitLabel="Add Work"
            submitting={submitting}
            submitDisabled={!canSubmit}
        >
            <Row className="g-3">
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => handleChange('company', e.target.value)}
                            valueKey="id"
                            labelKey="company_name"
                            disabled
                        />
                    </Col>
                )}

                <Col md={12}>
                    {isProjectFixed ? (
                        <Form.Group>
                            <Form.Label className="fw-medium text-dark">Project</Form.Label>
                            <div
                                className="p-2 px-3 rounded d-flex align-items-center gap-2"
                                style={{
                                    minHeight: '38px',
                                    backgroundColor: 'var(--bs-tertiary-bg, #f1f5f9)',
                                    cursor: 'not-allowed',
                                }}
                            >
                                {preselectedProject && (
                                    <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold font-monospace px-2 py-1">
                                        {preselectedProject}
                                    </span>
                                )}
                                {preselectedProject && preselectedProjectName && <span className="text-muted">—</span>}
                                {preselectedProjectName ? (
                                    <span className="text-dark fw-semibold">{preselectedProjectName}</span>
                                ) : (
                                    !preselectedProject && <span className="text-muted">—</span>
                                )}
                            </div>
                            <Form.Text className="text-muted fs-12">Work will be added under this project.</Form.Text>
                        </Form.Group>
                    ) : (
                        <UniversalSearchableDropdown
                            label={projectField?.label || 'Project'}
                            required
                            options={projectField?.options || []}
                            fetchOptions={projectField?.fetchOptions}
                            value={formData.project}
                            onChange={(e) => handleChange('project', e.target.value)}
                            placeholder={projectField?.placeholder || 'Select project…'}
                            showIcon={false}
                            disabled={projectField?.disabled}
                            valueKey="value"
                            labelKey="label"
                            hasMore={projectField?.hasMore}
                            nextUrl={projectField?.nextUrl}
                        />
                    )}
                </Col>

                <Col md={6}>
                    <Form.Group>
                        <Form.Label>
                            Work Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            placeholder="e.g. Foundation Work Phase 1"
                            required
                            autoFocus
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <UniversalDatePicker
                        label="Expected Delivery Date"
                        value={formData.expected_delivery_date}
                        onChange={(e) => handleChange('expected_delivery_date', e.target.value)}
                        min={getTodayString()}
                    />
                </Col>

                <Col md={12}>
                    <UniversalSearchableDropdown
                        label={parentWorkField?.label || 'Parent Work'}
                        options={parentWorkField?.options || []}
                        fetchOptions={parentWorkField?.fetchOptions}
                        value={formData.parent_work}
                        onChange={(e) => handleChange('parent_work', e.target.value)}
                        placeholder={parentWorkField?.placeholder || 'None (optional)'}
                        showIcon={false}
                        disabled={parentWorkField?.disabled || !effectiveProject}
                        valueKey="value"
                        labelKey="label"
                        hasMore={parentWorkField?.hasMore}
                        nextUrl={parentWorkField?.nextUrl}
                    />
                </Col>
            </Row>

            <div className="alert alert-info mb-0 mt-3 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:info-circle-broken" className="fs-18" />
                <small>
                    <strong>Note:</strong> Work ID is auto-generated by the system.
                </small>
            </div>
        </AppModal>
    );
};

export default CreateWorkModal;
