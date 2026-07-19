'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { workBreakdownApi } from '../utils/workBreakdownApi';
import { showToast } from '@/utils/toast';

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
    const [workTypes, setWorkTypes] = useState([]);
    const [loadingOptions, setLoadingOptions] = useState(false);

    const companyId = workBreakdown?.work_type?.company?.id;

    const loadWorkTypes = useCallback(async (cId) => {
        if (!cId) return;
        setLoadingOptions(true);
        try {
            const utils = await workBreakdownApi.getUtils(cId);
            setWorkTypes(Array.isArray(utils?.work_types) ? utils.work_types : []);
        } catch (err) {
            showToast(err.message || 'Failed to load work types.', 'danger');
        } finally {
            setLoadingOptions(false);
        }
    }, []);

    useEffect(() => {
        if (show && workBreakdown) {
            setFormData({
                name: workBreakdown.name || '',
                work_type: workBreakdown.work_type?.id || '',
            });
            if (companyId) {
                loadWorkTypes(companyId);
            }
        }
    }, [show, workBreakdown, companyId, loadWorkTypes]);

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

    const workTypeOptions = useMemo(() => {
        return workTypes.map((w) => ({
            value: w.id,
            label: w.work_type,
        }));
    }, [workTypes]);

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
            submitDisabled={!formData.name.trim() || !formData.work_type || loadingOptions}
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
                        label="Work Type"
                        required
                        options={workTypeOptions}
                        value={formData.work_type}
                        onChange={(e) => handleChange('work_type', e.target.value)}
                        placeholder="Select Work Type"
                        showIcon={false}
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
