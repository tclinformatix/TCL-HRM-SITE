'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { companyDepartmentApi } from '../utils/companyDepartmentApi';

const EditCompanyDepartmentModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companies = [],
    submitting = false,
}) => {
    const [errors, setErrors] = useState({});
    const [lookupLoading, setLookupLoading] = useState(false);

    const [lookups, setLookups] = useState({
        locations: [],
        parentDepartments: [],
        departmentTypes: [],
    });

    const [formData, setFormData] = useState({
        company: '',
        name: '',
        department_id_prefix: '0',
        location: '',
        parent_department: '',
        department_type: [],
        description: '',
    });

    const loadCompanyLookups = useCallback(async (companyId) => {
        if (!companyId) return;

        setLookupLoading(true);
        try {
            const res = await companyDepartmentApi.getUtils({
                company_id: companyId,
                location: 'true',
                department: 'true',
                department_type: 'true',
            });

            const locs = (res?.locations?.results || res?.locations || []).map((l) => ({
                value: l.id,
                label: l.location_code ? `${l.name} (${l.location_code})` : l.name,
            }));

            const pDepts = (res?.parent_departments?.results || res?.parent_departments || [])
                .filter((d) => !record?.id || String(d.id) !== String(record.id))
                .map((d) => ({
                    value: d.id,
                    label: d.department_code ? `${d.name} (${d.department_code})` : d.name,
                }));

            const dTypes = (res?.department_types?.results || res?.department_types || []).map((t) => ({
                id: t.id,
                name: t.department_type || t.name,
                description: t.description || '',
            }));

            setLookups({
                locations: locs,
                parentDepartments: pDepts,
                departmentTypes: dTypes,
            });
        } catch (err) {
            console.error('Failed to load department lookups:', err);
        } finally {
            setLookupLoading(false);
        }
    }, [record?.id]);

    useEffect(() => {
        if (show && record) {
            const companyVal = record.company ? String(record.company) : '';
            setErrors({});
            setFormData({
                company: companyVal,
                name: record.name || '',
                department_id_prefix: record.department_id_prefix !== undefined && record.department_id_prefix !== null ? String(record.department_id_prefix) : '0',
                location: record.location ? String(record.location) : '',
                parent_department: record.parent_department ? String(record.parent_department) : '',
                department_type: Array.isArray(record.department_type)
                    ? record.department_type.map(Number)
                    : [],
                description: record.description || '',
            });

            if (companyVal) {
                loadCompanyLookups(companyVal);
            }
        }
    }, [show, record, loadCompanyLookups]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
        if (errors[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
    };

    const handleDepartmentTypeToggle = (typeId) => {
        const idNum = Number(typeId);
        setFormData((prev) => {
            const current = Array.isArray(prev.department_type) ? prev.department_type : [];
            const exists = current.includes(idNum);
            const updated = exists ? current.filter((id) => id !== idNum) : [...current, idNum];
            return { ...prev, department_type: updated };
        });
        if (errors.department_type) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next.department_type;
                return next;
            });
        }
    };

    const validate = () => {
        const newErrors = {};

        if (!formData.name?.trim()) {
            newErrors.name = 'Department Name is required.';
        } else if (formData.name.trim().length < 2) {
            newErrors.name = 'Department Name must be at least 2 characters.';
        }

        if (formData.department_id_prefix === '' || formData.department_id_prefix === null || formData.department_id_prefix === undefined) {
            newErrors.department_id_prefix = 'Department ID prefix is required.';
        } else if (!/^\d+$/.test(String(formData.department_id_prefix).trim())) {
            newErrors.department_id_prefix = 'Department ID prefix must be a positive integer or 0.';
        }

        if (!Array.isArray(formData.department_type) || formData.department_type.length === 0) {
            newErrors.department_type = 'At least one Department Type is required.';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        const payload = {
            name: formData.name.trim(),
            department_id_prefix: String(formData.department_id_prefix).trim(),
            location: formData.location ? Number(formData.location) : null,
            parent_department: formData.parent_department ? Number(formData.parent_department) : null,
            department_type: Array.isArray(formData.department_type) ? formData.department_type : [],
            description: formData.description?.trim() || '',
        };

        if (record?.id) {
            onSubmit(record.id, payload);
        }
    };

    return (
        <AppModal
            guideId="company-department/detail.edit"
            show={show}
            onHide={onHide}
            title={`Edit Department: ${record?.name || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting || lookupLoading}
            submitDisabled={!formData.name?.trim() || !formData.department_type?.length}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Affiliated Company (Read-Only) */}
                    <Col md={6} {...guideAnchor('company-department/detail.edit.field.company')}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            label="Affiliated Company"
                            disabled={true}
                        />
                    </Col>

                    {/* Department Name */}
                    <Col md={6} {...guideAnchor('company-department/detail.edit.field.name')}>
                        <Form.Group>
                            <Form.Label>
                                Department Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Software Engineering"
                                value={formData.name}
                                maxLength={100}
                                onChange={(e) => handleChange('name', e.target.value)}
                                isInvalid={!!errors.name}
                                disabled={submitting}
                                required
                            />
                            <Form.Control.Feedback type="invalid">
                                {errors.name}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Department ID Prefix */}
                    <Col md={6} {...guideAnchor('company-department/detail.edit.field.department_id_prefix')}>
                        <Form.Group>
                            <Form.Label>
                                Department ID Prefix <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. 101 or 0"
                                value={formData.department_id_prefix}
                                onChange={(e) => handleChange('department_id_prefix', e.target.value)}
                                isInvalid={!!errors.department_id_prefix}
                                disabled={submitting}
                                required
                            />
                            <Form.Text className="text-muted fs-11">
                                Numeric prefix used for generating Employee IDs.
                            </Form.Text>
                            <Form.Control.Feedback type="invalid">
                                {errors.department_id_prefix}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Location Selection */}
                    <Col md={6} {...guideAnchor('company-department/detail.edit.field.location')}>
                        <UniversalSearchableDropdown
                            label="Location"
                            options={lookups.locations}
                            value={formData.location || ''}
                            onChange={(e) => handleChange('location', e.target.value)}
                            placeholder="Select Location (Optional)"
                            showIcon={false}
                            disabled={submitting || lookupLoading}
                        />
                    </Col>

                    {/* Parent Department */}
                    <Col md={6} {...guideAnchor('company-department/detail.edit.field.parent_department')}>
                        <UniversalSearchableDropdown
                            label="Parent Department"
                            options={lookups.parentDepartments}
                            value={formData.parent_department || ''}
                            onChange={(e) => handleChange('parent_department', e.target.value)}
                            placeholder="Select Parent Department (Optional)"
                            showIcon={false}
                            disabled={submitting || lookupLoading}
                        />
                    </Col>

                    {/* Department Types Multi-Select */}
                    <Col md={6} {...guideAnchor('company-department/detail.edit.field.department_type')}>
                        <SearchableCheckboxList
                            label="Department Types"
                            required={true}
                            items={lookups.departmentTypes}
                            selectedIds={formData.department_type.map(String)}
                            onToggle={(id) => handleDepartmentTypeToggle(id)}
                            onSelectAll={(ids, select) => {
                                setFormData((prev) => {
                                    const idsNum = ids.map(Number);
                                    const current = Array.isArray(prev.department_type) ? prev.department_type : [];
                                    if (select) {
                                        const combined = Array.from(new Set([...current, ...idsNum]));
                                        return { ...prev, department_type: combined };
                                    } else {
                                        return { ...prev, department_type: current.filter((idVal) => !idsNum.includes(idVal)) };
                                    }
                                });
                                if (select && errors.department_type) {
                                    setErrors((prev) => {
                                        const next = { ...prev };
                                        delete next.department_type;
                                        return next;
                                    });
                                }
                            }}
                            placeholder="Search department types..."
                            emptyText="No department types available."
                            showIdBadge={false}
                            dropdown={true}
                            disabled={submitting || lookupLoading}
                        />
                        {errors.department_type && (
                            <small className="text-danger d-block mt-1">{errors.department_type}</small>
                        )}
                    </Col>

                    {/* Description */}
                    <Col md={12} {...guideAnchor('company-department/detail.edit.field.description')}>
                        <Form.Group>
                            <Form.Label>Description / Notes</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter department responsibilities, purpose, or organizational notes..."
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default EditCompanyDepartmentModal;
