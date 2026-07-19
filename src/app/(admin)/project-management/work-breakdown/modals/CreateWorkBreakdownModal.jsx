'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { workBreakdownApi } from '../utils/workBreakdownApi';

const CreateWorkBreakdownModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    preselectedWorkType = '',
    disableWorkType = false,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        work_type: '',
        name: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                work_type: preselectedWorkType || '',
                name: '',
            });
        }
    }, [show, preselectedCompany, preselectedWorkType]);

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
                value: formData.company,
                queryParamKey: 'company_id',
            },
            work_type: dropdownFields.work_type,
        },
        {
            autoFetch: show,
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

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Work Breakdown"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Create Work Breakdown"
            submitting={submitting}
            submitDisabled={!formData.name.trim() || !formData.work_type}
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
                    <UniversalSearchableDropdown
                        label={workTypeField?.label || 'Work Type'}
                        required
                        options={workTypeField?.options || []}
                        fetchOptions={workTypeField?.fetchOptions}
                        value={formData.work_type}
                        onChange={(e) => handleChange('work_type', e.target.value)}
                        placeholder={workTypeField?.placeholder || 'Select Work Type'}
                        showIcon={false}
                        disabled={disableWorkType || workTypeField?.disabled}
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
                            placeholder="e.g. Architectural plans"
                            required
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateWorkBreakdownModal;
