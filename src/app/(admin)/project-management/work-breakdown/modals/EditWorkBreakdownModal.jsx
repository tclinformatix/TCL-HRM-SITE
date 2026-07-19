'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { workBreakdownApi } from '../utils/workBreakdownApi';

const EditWorkBreakdownModal = ({
    show,
    onHide,
    onSubmit,
    workBreakdown = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        name: '',
        work_type: '',
    });

    const companyId = workBreakdown?.work_type?.company?.id || '';

    useEffect(() => {
        if (show && workBreakdown) {
            setFormData({
                name: workBreakdown.name || '',
                work_type: workBreakdown.work_type?.id || '',
            });
        }
    }, [show, workBreakdown]);

    const dropdownFields = useMemo(() => ({
        work_type: {
            dependsOn: 'company',
            apiKey: 'work_type',
            queryParamKey: 'work_type_id',
            responseKey: 'work_type',
            searchParam: 'work_type_search',
            pageParam: 'work_type_page',
            label: 'Work Type',
            valueKey: 'id',
            labelKey: 'work_type',
        },
    }), []);

    const { fields } = useDependencyDropdowns(
        workBreakdownApi.getUtils,
        {
            company: {
                value: companyId,
                queryParamKey: 'company_id',
            },
            work_type: dropdownFields.work_type,
        },
        {
            autoFetch: show && !!companyId,
            syncToUrl: false,
        }
    );

    const workTypeField = fields.find((f) => f.queryParamKey === 'work_type_id');

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.name.trim() || !formData.work_type) {
            return;
        }

        onSubmit({
            name: formData.name.trim(),
            work_type: Number(formData.work_type),
        });
    };

    const companyName = workBreakdown?.work_type?.company?.company_name || '';
    const projectName = workBreakdown?.project?.project_name
        ? `${workBreakdown.project.project_name} (${workBreakdown.project.project_code || ''})`
        : workBreakdown?.project_name || '';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Work Breakdown"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Update Work Breakdown"
            submitting={submitting}
            submitDisabled={!formData.name.trim() || !formData.work_type}
        >
            <Row className="g-3">
                {companyName && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Company</Form.Label>
                            <Form.Control
                                type="text"
                                value={companyName}
                                disabled
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>
                )}

                {projectName && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Project</Form.Label>
                            <Form.Control
                                type="text"
                                value={projectName}
                                disabled
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>
                )}

                <Col md={12}>
                    <UniversalSearchableDropdown
                        label={workTypeField?.label || 'Work Type'}
                        required
                        options={workTypeField?.options || []}
                        fetchOptions={workTypeField?.fetchOptions}
                        value={formData.work_type}
                        onChange={(e) => handleChange('work_type', e.target.value)}
                        placeholder={workTypeField?.placeholder || 'Select Work Type'}
                        showIcon={false}
                        disabled={workTypeField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={workTypeField?.hasMore}
                        nextUrl={workTypeField?.nextUrl}
                    />
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>
                            Work Breakdown Name <span className="text-danger">*</span>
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
            </Row>
        </AppModal>
    );
};

export default EditWorkBreakdownModal;
