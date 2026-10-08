'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { workShiftApi } from '../utils/workShiftApi';
import { guideAnchor } from '@/guidance/anchor';

const CreateWorkShiftModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        location: '',
        department: '',
        name: '',
        start_time: '09:00:00',
        end_time: '18:00:00',
        break_duration_minutes: 60,
        flexible_hours: false,
        grace_period_minutes: 15,
        is_night_shift: false,
        repeat_late_schedule: 0,
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                location: '',
                department: '',
                name: '',
                start_time: '09:00:00',
                end_time: '18:00:00',
                break_duration_minutes: 60,
                flexible_hours: false,
                grace_period_minutes: 15,
                is_night_shift: false,
                repeat_late_schedule: 0,
            });
        }
    }, [show, preselectedCompany]);

    const dropdownFields = useMemo(() => ({
        location: {
            dependsOn: 'company',
            apiKey: 'location',
            queryParamKey: 'location_id',
            responseKey: 'locations',
            searchParam: 'location_search',
            pageParam: 'locations_page',
            label: 'Location',
            valueKey: 'id',
            labelKey: (loc) => `${loc.name} (${loc.location_code || ''})`,
        },
        department: {
            dependsOn: 'company',
            optionalDependsOn: 'location',
            apiKey: 'department',
            queryParamKey: 'department_id',
            responseKey: 'departments',
            searchParam: 'department_search',
            pageParam: 'departments_page',
            label: 'Department',
            valueKey: 'id',
            labelKey: (dept) => `${dept.name} (${dept.department_code || ''})`,
        },
    }), []);

    const { fields } = useDependencyDropdowns(
        workShiftApi.getUtils,
        {
            company: {
                value: formData.company,
                queryParamKey: 'company_id',
            },
            location: {
                ...dropdownFields.location,
                value: formData.location,
            },
            department: {
                ...dropdownFields.department,
                value: formData.department,
            },
        },
        {
            autoFetch: show,
            syncUrl: false,
        }
    );

    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const departmentField = fields.find((f) => f.queryParamKey === 'department_id');

    const handleChange = (key, value) => {
        setFormData((prev) => {
            const nextState = {
                ...prev,
                [key]: value,
            };
            if (key === 'company') {
                nextState.location = '';
                nextState.department = '';
            } else if (key === 'location') {
                nextState.department = '';
            }
            return nextState;
        });
    };

    const formatTime = (t) => {
        if (!t) return t;
        const parts = t.split(':');
        if (parts.length === 2) {
            return `${t}:00`;
        }
        return t;
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.company || !formData.location || !formData.department || !formData.name.trim() || !formData.start_time || !formData.end_time) {
            return;
        }

        onSubmit({
            company: [Number(formData.company)],
            location: [Number(formData.location)],
            department: [Number(formData.department)],
            name: formData.name.trim(),
            start_time: formatTime(formData.start_time),
            end_time: formatTime(formData.end_time),
            break_duration_minutes: Number(formData.break_duration_minutes),
            flexible_hours: formData.flexible_hours,
            grace_period_minutes: Number(formData.grace_period_minutes),
            is_night_shift: formData.is_night_shift,
            repeat_late_schedule: Number(formData.repeat_late_schedule || 0),
        });
    };

    const isInvalid = !formData.company || !formData.location || !formData.department || !formData.name.trim() || !formData.start_time || !formData.end_time;

    return (
        <AppModal
            guideId="workshifts.create"
            show={show}
            onHide={onHide}
            title="Create Work Shift"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Work Shift"
            submitting={submitting}
            submitDisabled={isInvalid}
        >
            <Row className="g-3">
                <Col md={6} {...guideAnchor('workshifts.create.field.company')}>
                    <CompanyFilter
                        options={companies}
                        value={formData.company}
                        onChange={(e) => handleChange('company', e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.location')}>
                    <UniversalSearchableDropdown
                        label={locationField?.label || 'Location'}
                        required
                        options={locationField?.options || []}
                        fetchOptions={locationField?.fetchOptions}
                        value={formData.location}
                        onChange={(e) => handleChange('location', e.target.value)}
                        placeholder={locationField?.placeholder || 'Select Location'}
                        showIcon={false}
                        disabled={locationField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={locationField?.hasMore}
                        nextUrl={locationField?.nextUrl}
                    />
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.department')}>
                    <UniversalSearchableDropdown
                        label={departmentField?.label || 'Department'}
                        required
                        options={departmentField?.options || []}
                        fetchOptions={departmentField?.fetchOptions}
                        value={formData.department}
                        onChange={(e) => handleChange('department', e.target.value)}
                        placeholder={departmentField?.placeholder || 'Select Department'}
                        showIcon={false}
                        disabled={departmentField?.disabled}
                        valueKey="value"
                        labelKey="label"
                        hasMore={departmentField?.hasMore}
                        nextUrl={departmentField?.nextUrl}
                    />
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.name')}>
                    <Form.Group>
                        <Form.Label>
                            Shift Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            placeholder="e.g. Morning Shift"
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.start_time')}>
                    <Form.Group>
                        <Form.Label>
                            Start Time <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="time"
                            value={formData.start_time}
                            onChange={(e) => handleChange('start_time', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.end_time')}>
                    <Form.Group>
                        <Form.Label>
                            End Time <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="time"
                            value={formData.end_time}
                            onChange={(e) => handleChange('end_time', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.break_duration_minutes')}>
                    <Form.Group>
                        <Form.Label>Break Duration (Minutes)</Form.Label>
                        <Form.Control
                            type="number"
                            value={formData.break_duration_minutes}
                            onChange={(e) => handleChange('break_duration_minutes', e.target.value)}
                            placeholder="60"
                        />
                    </Form.Group>
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.grace_period_minutes')}>
                    <Form.Group>
                        <Form.Label>Grace Period (Minutes)</Form.Label>
                        <Form.Control
                            type="number"
                            value={formData.grace_period_minutes}
                            onChange={(e) => handleChange('grace_period_minutes', e.target.value)}
                            placeholder="15"
                        />
                    </Form.Group>
                </Col>

                <Col md={6} {...guideAnchor('workshifts.create.field.repeat_late_schedule')}>
                    <Form.Group>
                        <Form.Label>Repeat Late Schedule (Count)</Form.Label>
                        <Form.Control
                            type="number"
                            value={formData.repeat_late_schedule}
                            onChange={(e) => handleChange('repeat_late_schedule', e.target.value)}
                            placeholder="0"
                        />
                    </Form.Group>
                </Col>

                <Col md={12} className="mt-3">
                    <Row>
                        <Col md={6} {...guideAnchor('workshifts.create.field.flexible_hours')}>
                            <Form.Check
                                type="checkbox"
                                id="flexible_hours"
                                label="Flexible Hours"
                                checked={formData.flexible_hours}
                                onChange={(e) => handleChange('flexible_hours', e.target.checked)}
                            />
                        </Col>
                        <Col md={6} {...guideAnchor('workshifts.create.field.is_night_shift')}>
                            <Form.Check
                                type="checkbox"
                                id="is_night_shift"
                                label="Night Shift"
                                checked={formData.is_night_shift}
                                onChange={(e) => handleChange('is_night_shift', e.target.checked)}
                            />
                        </Col>
                    </Row>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateWorkShiftModal;
