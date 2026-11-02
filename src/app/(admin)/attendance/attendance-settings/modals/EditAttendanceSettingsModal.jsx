'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Tabs, Tab } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { guideAnchor } from '@/guidance/anchor';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import PunchWindowFields, { DEFAULT_PUNCH_WINDOW, punchWindowFromRecord } from '../components/PunchWindowFields';

const EditAttendanceSettingsModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companies = [],
    choices = {},
    submitting = false,
}) => {
    const [activeTab, setActiveTab] = useState('general');
    const [formData, setFormData] = useState({
        company: '',
        tracking_methods: [],
        working_days: [],
        standard_work_hours: 8,
        overtime_enabled: true,
        geolocation_required: false,
        strict_attendance: false,
        auto_lock_enabled: true,
        lock_day_of_month: 5,
        week_start_date: 'monday',
        ...DEFAULT_PUNCH_WINDOW,
    });

    const trackingMethods = choices.tracking_methods || {};
    const dayChoices = choices.day_choices || {};

    const normalizeWeekStart = (val, choicesList = {}) => {
        if (val === undefined || val === null) return 'monday';
        if (typeof val === 'number') {
            const days = Object.keys(choicesList);
            return days[val] || 'monday';
        }
        return String(val).toLowerCase();
    };

    useEffect(() => {
        if (show && record) {
            setFormData({
                company: record.company || '',
                tracking_methods: (record.tracking_methods || []).map((tm) => tm.toLowerCase()),
                working_days: (record.working_days || []).map((day) => day.toLowerCase()),
                standard_work_hours: record.standard_work_hours ? parseFloat(record.standard_work_hours) : 8,
                overtime_enabled: !!record.overtime_enabled,
                geolocation_required: !!record.geolocation_required,
                strict_attendance: !!record.strict_attendance,
                auto_lock_enabled: !!record.auto_lock_enabled,
                lock_day_of_month: record.lock_day_of_month ?? 5,
                week_start_date: normalizeWeekStart(record.week_start_date, dayChoices),
                ...punchWindowFromRecord(record),
            });
            setActiveTab('general');
        }
    }, [show, record, choices]);

    const handleInputChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleCheckboxChange = (field, value, checked) => {
        setFormData((prev) => {
            const list = prev[field] || [];
            const updated = checked
                ? [...list, value]
                : list.filter((item) => item !== value);
            return {
                ...prev,
                [field]: updated,
            };
        });
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        
        const daysList = Object.keys(dayChoices);
        const weekStartIndex = daysList.indexOf(formData.week_start_date);
        
        onSubmit({
            ...formData,
            week_start_date: weekStartIndex !== -1 ? weekStartIndex : 0
        });
    };

    return (
        <AppModal
            guideId="attendance-settings.edit"
            show={show}
            onHide={onHide}
            title="Edit Attendance Settings"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Update Settings"
            submitting={submitting}
        >
            <div className="mb-3" {...guideAnchor('attendance-settings.edit.field.company')}>
                <CompanyFilter
                    options={companies}
                    value={formData.company}
                    disabled
                    valueKey="id"
                    labelKey={(c) => c.name || c.company_name}
                />
            </div>

            <Tabs
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || 'general')}
                className="mb-3"
            >
                <Tab eventKey="general" title={<span {...guideAnchor('attendance-settings.edit.tab.general')}>General Settings</span>}>
                    <Row className="g-3 mt-1">
                        <Col md={6} {...guideAnchor('attendance-settings.edit.field.standard_work_hours')}>
                            <Form.Group>
                                <Form.Label>Standard Work Hours</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    max="24"
                                    step="0.5"
                                    value={formData.standard_work_hours}
                                    onChange={(e) => handleInputChange('standard_work_hours', parseFloat(e.target.value) || '')}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('attendance-settings.edit.field.week_start_date')}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    label="Week Start Date"
                                    value={formData.week_start_date}
                                    onChange={(e) => handleInputChange('week_start_date', e.target.value)}
                                    options={Object.entries(dayChoices).map(([key, val]) => ({ value: key, label: val }))}
                                    showIcon={false}
                                    isClearable={false}
                                    required
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Tab>

                <Tab eventKey="days-methods" title={<span {...guideAnchor('attendance-settings.edit.tab.days-methods')}>Working Days & Tracking</span>}>
                    <Row className="g-3 mt-1">
                        <Col md={6} {...guideAnchor('attendance-settings.edit.field.working_days')}>
                            <Form.Label className="fw-semibold">Working Days</Form.Label>
                            <div className="border rounded p-3 bg-light-subtle" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                                {Object.entries(dayChoices).map(([key, val]) => (
                                    <Form.Check
                                        key={key}
                                        type="checkbox"
                                        id={`edit-day-${key}`}
                                        label={val}
                                        checked={formData.working_days.includes(key)}
                                        onChange={(e) => handleCheckboxChange('working_days', key, e.target.checked)}
                                        className="mb-2"
                                    />
                                ))}
                            </div>
                        </Col>

                        <Col md={6} {...guideAnchor('attendance-settings.edit.field.tracking_methods')}>
                            <Form.Label className="fw-semibold">Tracking Methods</Form.Label>
                            <div className="border rounded p-3 bg-light-subtle" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                                {Object.entries(trackingMethods).map(([key, val]) => (
                                    <Form.Check
                                        key={key}
                                        type="checkbox"
                                        id={`edit-method-${key}`}
                                        label={val}
                                        checked={formData.tracking_methods.includes(key)}
                                        onChange={(e) => handleCheckboxChange('tracking_methods', key, e.target.checked)}
                                        className="mb-2"
                                    />
                                ))}
                            </div>
                        </Col>
                    </Row>
                </Tab>

                <Tab eventKey="rules" title={<span {...guideAnchor('attendance-settings.edit.tab.rules')}>Validation & Locking</span>}>
                    <Row className="g-3 mt-1">
                        <Col md={6}>
                            <div {...guideAnchor('attendance-settings.edit.field.overtime_enabled')}>
                            <Form.Check
                                type="switch"
                                id="edit-overtime-enabled"
                                label="Overtime Enabled"
                                checked={formData.overtime_enabled}
                                onChange={(e) => handleInputChange('overtime_enabled', e.target.checked)}
                                className="mb-3"
                            />
                            </div>
                            <div {...guideAnchor('attendance-settings.edit.field.geolocation_required')}>
                            <Form.Check
                                type="switch"
                                id="edit-geolocation-required"
                                label="Geolocation Required"
                                checked={formData.geolocation_required}
                                onChange={(e) => handleInputChange('geolocation_required', e.target.checked)}
                                className="mb-3"
                            />
                            </div>
                        </Col>

                        <Col md={6}>
                            <div {...guideAnchor('attendance-settings.edit.field.strict_attendance')}>
                            <Form.Check
                                type="switch"
                                id="edit-strict-attendance"
                                label="Strict Attendance"
                                checked={formData.strict_attendance}
                                onChange={(e) => handleInputChange('strict_attendance', e.target.checked)}
                                className="mb-3"
                            />
                            </div>
                            <div {...guideAnchor('attendance-settings.edit.field.auto_lock_enabled')}>
                            <Form.Check
                                type="switch"
                                id="edit-auto-lock-enabled"
                                label="Auto Lock Enabled"
                                checked={formData.auto_lock_enabled}
                                onChange={(e) => handleInputChange('auto_lock_enabled', e.target.checked)}
                                className="mb-3"
                            />
                            </div>
                            {formData.auto_lock_enabled && (
                                <Form.Group className="mt-2 ms-4" {...guideAnchor('attendance-settings.edit.field.lock_day_of_month')}>
                                    <Form.Label>Lock Day of Month</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min="1"
                                        max="31"
                                        value={formData.lock_day_of_month}
                                        onChange={(e) => handleInputChange('lock_day_of_month', parseInt(e.target.value) || '')}
                                        required
                                    />
                                </Form.Group>
                            )}
                        </Col>
                    </Row>
                </Tab>
                <Tab eventKey="punch-window" title={<span {...guideAnchor('attendance-settings.edit.tab.punch-window')}>Punch Window</span>}>
                    <PunchWindowFields
                        value={formData}
                        onChange={handleInputChange}
                        idPrefix="edit"
                        guidePrefix="attendance-settings.edit"
                    />
                </Tab>
            </Tabs>
        </AppModal>
    );
};

export default EditAttendanceSettingsModal;
