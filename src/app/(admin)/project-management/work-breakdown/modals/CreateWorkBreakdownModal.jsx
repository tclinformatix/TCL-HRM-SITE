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
    preselectedProject = '',
    preselectedWorkType = '',
    preselectedParent = '',
    preselectedWorkTypeObj = null,
    preselectedParentObj = null,
    disableWorkType = false,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        project: '',
        work_type: '',
        parent: '',
        name: '',
    });

    const [drillDownParent, setDrillDownParent] = useState('');
    const [drillDownParentObj, setDrillDownParentObj] = useState(null);

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                project: preselectedProject || '',
                work_type: preselectedWorkType || '',
                parent: preselectedParent || '',
                name: '',
            });
            setDrillDownParent(preselectedParent || '');
            setDrillDownParentObj(preselectedParentObj || null);
        }
    }, [show, preselectedCompany, preselectedProject, preselectedWorkType, preselectedParent, preselectedParentObj]);

    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project_code',
            responseKey: 'projects',
            searchParam: 'project_search',
            pageParam: 'project_page',
            label: 'Project',
            valueKey: 'project_code',
            labelKey: (p) => (p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || ''),
        },
        work_type: {
            dependsOn: 'project',
            apiKey: 'work_type',
            queryParamKey: 'work_type_id',
            responseKey: 'work_type',
            searchParam: 'work_type_search',
            pageParam: 'work_type_page',
            label: 'Work Type',
            valueKey: 'id',
            labelKey: 'work_type',
        },
        parent: {
            dependsOn: 'work_type',
            optionalDependsOn: 'drillDownParent',
            apiKey: 'work_breakdown_hierarchy',
            queryParamKey: 'parent_id',
            responseKey: 'work_breakdown',
            searchParam: 'parent_search',
            pageParam: 'parent_page',
            label: 'Parent Work Breakdown',
            valueKey: 'id',
            labelKey: (item) => (item.code ? `${item.name} (${item.code})` : item.name || ''),
        },
    }), []);

    const { fields } = useDependencyDropdowns(
        workBreakdownApi.getUtils,
        {
            company: {
                value: formData.company,
                queryParamKey: 'company_id',
            },
            project: {
                ...dropdownFields.project,
                value: formData.project,
            },
            work_type: {
                ...dropdownFields.work_type,
                value: formData.work_type,
            },
            parent: dropdownFields.parent,
            drillDownParent: {
                value: drillDownParent,
                queryParamKey: 'parent_id',
            },
        },
        {
            autoFetch: show && !!formData.company,
            syncToUrl: false,
        }
    );

    const projectField = fields.find((f) => f.queryParamKey === 'project_code');
    const workTypeField = fields.find((f) => f.queryParamKey === 'work_type_id');
    const parentField = fields.find((f) => f.queryParamKey === 'parent_id');

    const handleChange = (key, value) => {
        setFormData((prev) => {
            const updated = {
                ...prev,
                [key]: value,
            };
            if (key === 'company') {
                updated.project = '';
                updated.work_type = '';
                updated.parent = '';
            } else if (key === 'project') {
                updated.work_type = '';
                updated.parent = '';
            } else if (key === 'work_type') {
                updated.parent = '';
                setDrillDownParent('');
                setDrillDownParentObj(null);
            }
            return updated;
        });
    };

    const handleParentChange = async (parentId) => {
        handleChange('parent', parentId);
        setDrillDownParent(parentId);
        if (parentId) {
            try {
                const details = await workBreakdownApi.getById(parentId);
                setDrillDownParentObj(details);
            } catch (err) {
                setDrillDownParentObj(null);
            }
        } else {
            setDrillDownParentObj(null);
        }
    };

    const handleGoUpParent = async () => {
        if (!drillDownParent) return;
        try {
            const details = await workBreakdownApi.getById(drillDownParent);
            const parentParentId = details.parent?.id || '';
            const parentParentObj = details.parent || null;

            handleChange('parent', parentParentId ? String(parentParentId) : '');
            setDrillDownParent(parentParentId ? String(parentParentId) : '');
            setDrillDownParentObj(parentParentObj);
        } catch (err) {
            handleChange('parent', '');
            setDrillDownParent('');
            setDrillDownParentObj(null);
        }
    };

    const handleResetParent = () => {
        handleChange('parent', '');
        setDrillDownParent('');
        setDrillDownParentObj(null);
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.name.trim() || !formData.work_type) {
            return;
        }

        onSubmit({
            name: formData.name.trim(),
            work_type: Number(formData.work_type),
            parent: formData.parent ? Number(formData.parent) : null,
        });
    };

    // Inject preselected work type if not present in options
    const workTypeOptions = useMemo(() => {
        const opts = [...(workTypeField?.options || [])];
        if (preselectedWorkTypeObj && !opts.some((o) => o.value === String(preselectedWorkTypeObj.id))) {
            opts.push({
                value: String(preselectedWorkTypeObj.id),
                label: preselectedWorkTypeObj.work_type || preselectedWorkTypeObj.name || '',
            });
        }
        return opts;
    }, [workTypeField?.options, preselectedWorkTypeObj]);

    // Inject preselected parent or current drilldown parent if not present in options
    const parentOptions = useMemo(() => {
        const opts = [...(parentField?.options || [])];
        const targetObj = drillDownParentObj || preselectedParentObj;
        if (targetObj && !opts.some((o) => o.value === String(targetObj.id))) {
            opts.push({
                value: String(targetObj.id),
                label: targetObj.code
                    ? `${targetObj.name} (${targetObj.code})`
                    : targetObj.name || '',
            });
        }
        return opts;
    }, [parentField?.options, preselectedParentObj, drillDownParentObj]);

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
                        label={projectField?.label || 'Project'}
                        required
                        options={projectField?.options || []}
                        fetchOptions={projectField?.fetchOptions}
                        value={formData.project}
                        onChange={(e) => handleChange('project', e.target.value)}
                        placeholder={projectField?.placeholder || 'Select Project'}
                        showIcon={false}
                        disabled={!!preselectedParent || projectField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={projectField?.hasMore}
                        nextUrl={projectField?.nextUrl}
                    />
                </Col>

                <Col md={12}>
                    <UniversalSearchableDropdown
                        label={workTypeField?.label || 'Work Type'}
                        required
                        options={workTypeOptions}
                        fetchOptions={workTypeField?.fetchOptions}
                        value={formData.work_type}
                        onChange={(e) => handleChange('work_type', e.target.value)}
                        placeholder={workTypeField?.placeholder || 'Select Work Type'}
                        showIcon={false}
                        disabled={disableWorkType || !!preselectedParent || workTypeField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={workTypeField?.hasMore}
                        nextUrl={workTypeField?.nextUrl}
                    />
                </Col>

                <Col md={12}>
                    <UniversalSearchableDropdown
                        label={parentField?.label || 'Parent Work Breakdown'}
                        options={parentOptions}
                        fetchOptions={parentField?.fetchOptions}
                        value={formData.parent}
                        onChange={(e) => handleParentChange(e.target.value)}
                        placeholder={preselectedParentObj ? 'Select Parent Work Breakdown' : (parentField?.placeholder || 'Select Parent Work Breakdown')}
                        showIcon={false}
                        disabled={!!preselectedParent || parentField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={parentField?.hasMore}
                        nextUrl={parentField?.nextUrl}
                    />
                    {!preselectedParent && drillDownParentObj && (
                        <div className="d-flex align-items-center justify-content-between mt-1 px-1">
                            <span className="text-muted fs-12">
                                Selected: <strong className="text-primary">{drillDownParentObj.name}</strong>
                            </span>
                            <div className="d-flex gap-2">
                                <button
                                    type="button"
                                    className="btn btn-link p-0 text-decoration-none fs-12 fw-medium"
                                    onClick={handleGoUpParent}
                                >
                                    ← Go Up
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-link p-0 text-decoration-none text-danger fs-12 fw-medium"
                                    onClick={handleResetParent}
                                >
                                    Reset
                                </button>
                            </div>
                        </div>
                    )}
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
