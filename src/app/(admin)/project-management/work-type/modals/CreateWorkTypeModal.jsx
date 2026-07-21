'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { workTypeApi } from '../utils/workTypeApi';

const CreateWorkTypeModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        project: '',
        work_type: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                project: '',
                work_type: '',
            });
        }
    }, [show, preselectedCompany]);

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
            labelKey: (p) => {
                if (!p) return '';
                return p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || '';
            },
        },
    }), []);

    const { fields } = useDependencyDropdowns(
        workTypeApi.getUtils,
        {
            company: {
                value: formData.company,
                queryParamKey: 'company_id',
            },
            project: dropdownFields.project,
        },
        {
            autoFetch: show,
            syncToUrl: false,
        }
    );

    const projectField = fields.find((f) => f.queryParamKey === 'project_code');

    const handleChange = (key, value) => {
        setFormData((prev) => {
            const nextState = {
                ...prev,
                [key]: value,
            };
            if (key === 'company') {
                nextState.project = '';
            }
            return nextState;
        });
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.company || !formData.project || !formData.work_type.trim()) {
            return;
        }

        onSubmit({
            company: formData.company,
            project: formData.project,
            work_type: formData.work_type.trim(),
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Work Type"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Create Work Type"
            submitting={submitting}
            submitDisabled={!formData.company || !formData.project || !formData.work_type.trim()}
        >
            <Row className="g-3">
                <Col md={12}>
                    <CompanyFilter
                        options={companies}
                        value={formData.company}
                        onChange={(e) => handleChange('company', e.target.value)}
                        valueKey="id"
                        labelKey="company_name"
                    />
                </Col>

                <Col md={12}>
                    <UniversalSearchableDropdown
                        label={projectField?.label || 'Project'}
                        required
                        options={projectField?.options || []}
                        fetchOptions={projectField?.fetchOptions}
                        value={formData.project}
                        onChange={(e) => handleChange('project', e.target.value)}
                        placeholder={projectField?.placeholder || 'Select Project'}
                        showIcon={false}
                        disabled={projectField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={projectField?.hasMore}
                        nextUrl={projectField?.nextUrl}
                    />
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>
                            Work Type Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.work_type}
                            onChange={(e) => handleChange('work_type', e.target.value)}
                            placeholder="e.g. Construction"
                            required
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateWorkTypeModal;
