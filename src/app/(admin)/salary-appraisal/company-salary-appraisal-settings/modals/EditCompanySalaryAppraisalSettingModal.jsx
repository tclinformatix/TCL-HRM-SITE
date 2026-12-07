'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';
import { MONTH_OPTIONS } from '../utils/companySalaryAppraisalSettingsApi';

const EditCompanySalaryAppraisalSettingModal = ({
    show,
    onHide,
    onSubmit,
    record,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        policy: '',
        month: 7,
        date: 1,
    });

    const companyId = record?.company || record?.company_details?.id;
    const companyName = record?.company_details?.name || record?.company_name || '—';

    // Populate form data from record
    useEffect(() => {
        if (show && record) {
            setFormData({
                policy: record.policy !== undefined && record.policy !== null ? String(record.policy) : '',
                month: record.month || 7,
                date: record.date !== undefined && record.date !== null ? record.date : 1,
            });
        }
    }, [show, record]);

    const validate = () => {
        if (formData.policy === '' || isNaN(formData.policy) || Number(formData.policy) < 0) {
            showToast('Please enter a valid policy percentage (>= 0)', 'warning');
            return false;
        }
        const monthNum = Number(formData.month);
        if (!formData.month || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
            showToast('Please select a valid month', 'warning');
            return false;
        }
        if (formData.date === '' || isNaN(formData.date) || Number(formData.date) < 1 || Number(formData.date) > 31) {
            showToast('Please enter a valid day of the month (1-31)', 'warning');
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        // Preserve current skip_employees when updating policy/schedule settings
        const currentSkipEmployees = Array.isArray(record?.skip_employees)
            ? record.skip_employees
            : [];

        onSubmit(record?.id, {
            policy: String(parseFloat(formData.policy).toFixed(2)),
            date: Number(formData.date),
            month: Number(formData.month),
            skip_employees: currentSkipEmployees,
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Salary Appraisal Setting"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Row className="g-3">
                {/* 1. Read-only Company Info */}
                <Col md={12}>
                    <div className="p-2 px-3 border rounded bg-light-subtle d-flex align-items-center justify-content-between">
                        <div>
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                                Company (Immutable)
                            </span>
                            <span className="fw-semibold text-dark fs-14">{companyName}</span>
                        </div>
                        {companyId && (
                            <Badge bg="secondary-subtle" className="text-secondary border font-monospace fs-11">
                                ID: #{companyId}
                            </Badge>
                        )}
                    </div>
                </Col>

                {/* 2. Appraisal Policy Percentage */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Appraisal Policy (%) <span className="text-danger">*</span>
                        </Form.Label>
                        <div className="input-group">
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                placeholder="e.g. 5.00"
                                value={formData.policy}
                                onChange={(e) =>
                                    setFormData((prev) => ({ ...prev, policy: e.target.value }))
                                }
                                required
                            />
                            <span className="input-group-text">%</span>
                        </div>
                        <Form.Text className="text-muted fs-11">
                            Annual percentage increment applied to base salary.
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 3. Effective Month */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Effective Month <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={MONTH_OPTIONS.map((m) => ({
                                value: String(m.value),
                                label: m.label,
                            }))}
                            value={formData.month !== undefined && formData.month !== null ? String(formData.month) : ''}
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setFormData((prev) => ({ ...prev, month: val ? Number(val) : '' }));
                            }}
                            placeholder="Select Month..."
                            showIcon={false}
                        />
                    </Form.Group>
                </Col>

                {/* 4. Execution Day */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Execution Day <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="1"
                            max="31"
                            placeholder="e.g. 1"
                            value={formData.date}
                            onChange={(e) =>
                                setFormData((prev) => ({ ...prev, date: e.target.value }))
                            }
                            required
                        />
                        <Form.Text className="text-muted fs-11">
                            Day of the specified month (1-31).
                        </Form.Text>
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default React.memo(EditCompanySalaryAppraisalSettingModal);
