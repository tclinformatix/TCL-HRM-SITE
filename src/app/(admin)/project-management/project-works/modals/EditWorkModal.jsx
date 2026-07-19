'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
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

const EditWorkModal = ({
    show,
    onHide,
    onSubmit,
    work = null,
    statusOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        name: '',
        status: 'pending',
        expected_delivery_date: '',
        parent_work: '',
    });

    const [localStatusOptions, setLocalStatusOptions] = useState(statusOptions || []);

    const companyId = work?.project_type?.company?.id || work?.company?.id || work?.company_id || '';
    const projectCode = work?.project_code || '';
    const projectName = work?.project_name || '';

    // Load status options if empty
    useEffect(() => {
        if (show && localStatusOptions.length === 0) {
            projectWorkApi.getUtils({ static: 'true' })
                .then(res => {
                    if (res?.project_work_status) {
                        const mapped = Object.entries(res.project_work_status).map(([value, label]) => ({
                            value,
                            label
                        }));
                        setLocalStatusOptions(mapped);
                    }
                })
                .catch(err => console.error(err));
        }
    }, [show, localStatusOptions.length]);

    useEffect(() => {
        if (show && work) {
            setFormData({
                name: work.project_work_name || '',
                status: work.project_work_status || 'pending',
                expected_delivery_date: work.expected_delivery_date || '',
                parent_work: work.parent_work || '',
            });
        }
    }, [show, work]);

    const dropdownFields = useMemo(() => ({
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
                value: companyId,
                queryParamKey: 'company_id',
            },
            project: {
                value: projectCode,
                queryParamKey: 'project_code',
            },
            parent_work: dropdownFields.parent_work,
        },
        {
            autoFetch: show && !!companyId && !!projectCode,
            syncToUrl: false,
        }
    );

    const parentWorkField = fields.find((f) => f.queryParamKey === 'parent_work');

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.name.trim()) return;

        onSubmit({
            project_work_name: formData.name.trim(),
            expected_delivery_date: formData.expected_delivery_date || null,
            project_work_status: formData.status,
            parent_work: formData.parent_work || null,
        });
    };

    const canSubmit = !submitting && Boolean(formData.name.trim());

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Work"
            size="lg"
            centered
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={!canSubmit}
        >
            <Row className="g-3">
                <Col md={12}>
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
                            {projectCode && (
                                <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold font-monospace px-2 py-1">
                                    {projectCode}
                                </span>
                            )}
                            {projectCode && projectName && <span className="text-muted">—</span>}
                            {projectName ? (
                                <span className="text-dark fw-semibold">{projectName}</span>
                            ) : (
                                !projectCode && <span className="text-muted">—</span>
                            )}
                        </div>
                    </Form.Group>
                </Col>

                <Col md={4}>
                    <Form.Group>
                        <Form.Label>
                            Work Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            placeholder="e.g. Earth Work"
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={4}>
                    <UniversalDatePicker
                        label="Expected Delivery Date"
                        value={formData.expected_delivery_date}
                        onChange={(e) => handleChange('expected_delivery_date', e.target.value)}
                        min={getTodayString()}
                    />
                </Col>

                <Col md={4}>
                    <Form.Group>
                        <Form.Label>
                            Status <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Select
                            value={formData.status}
                            onChange={(e) => handleChange('status', e.target.value)}
                            required
                        >
                            {localStatusOptions.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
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
                        disabled={parentWorkField?.disabled}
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
                    <strong>Note:</strong> Work ID is auto-generated by the system. You can update the work name, status, and expected delivery date.
                </small>
            </div>
        </AppModal>
    );
};

export default EditWorkModal;
