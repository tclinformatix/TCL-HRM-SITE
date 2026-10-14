import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import AppModal from '@/components/ui/AppModal';
import { employeeRegularizationApi } from '../utils/employeeRegularizationApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { guideAnchor } from '@/guidance/anchor';

const EditEmployeeRegularizationModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const searchParams = useSearchParams();
    const [formData, setFormData] = useState({
        approved_status: '',
        leave_type: '',
        check_in_time: '',
        check_out_time: '',
        reviewer_comments: '',
    });

    const [attendanceChoices, setAttendanceChoices] = useState([]);
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [loadingUtils, setLoadingUtils] = useState(false);

    // Fetch static choices
    useEffect(() => {
        if (show) {
            setLoadingUtils(true);
            employeeRegularizationApi.getUtils({ static: 'true' })
                .then((res) => {
                    if (res && res.attendance_choices) {
                        setAttendanceChoices(res.attendance_choices);
                    }
                })
                .catch((err) => {
                    console.error('Failed to fetch attendance choices', err);
                })
                .finally(() => {
                    setLoadingUtils(false);
                });
        }
    }, [show]);

    // Fetch leave types when record and company are available
    useEffect(() => {
        const companyId = searchParams.get('company_id') || searchParams.get('company') || record?.employee_details?.company_id || record?.company_id || record?.company;
        if (show && companyId) {
            employeeRegularizationApi.getUtils({ companyId, leave: 'true' })
                .then((res) => {
                    if (res && res.leave && res.leave.results) {
                        setLeaveTypes(res.leave.results);
                    }
                })
                .catch((err) => {
                    console.error('Failed to fetch leave types', err);
                });
        }
    }, [show, record, searchParams]);

    // Pre-fill form when record changes
    useEffect(() => {
        if (show && record) {
            const reg = record.regularization_details || {};
            const apr = record.approval_details || {};

            const extractTime = (timeStr) => {
                if (!timeStr) return '';
                if (timeStr.includes(' ')) {
                    return timeStr.split(' ')[1].substring(0, 5); // "HH:MM"
                }
                if (timeStr.includes('T')) {
                    return timeStr.split('T')[1].substring(0, 5);
                }
                return timeStr.substring(0, 5);
            };

            setFormData({
                approved_status: apr.approved_requested_status || reg.requested_status || '',
                leave_type: apr.leave_type || reg.requested_leave_type?.id || '',
                check_in_time: extractTime(apr.approved_check_in_time || reg.requested_check_in_time) || '09:00',
                check_out_time: extractTime(apr.approved_check_out_time || reg.requested_check_out_time) || '18:00',
                reviewer_comments: apr.reviewer_comments || '',
            });
        }
    }, [show, record]);

    const handleChange = (field, val) => {
        setFormData((prev) => ({
            ...prev,
            [field]: val,
            ...(field === 'approved_status' && val !== 'on_leave' ? { leave_type: '' } : {}),
            ...(field === 'approved_status' && val === 'on_leave' ? { check_in_time: '', check_out_time: '' } : {}),
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!record) return;

        const dateVal = record.regularization_details?.date || record.attendance_details?.date;

        const payload = {
            reviewer_comments: formData.reviewer_comments,
            approved_status: formData.approved_status,
        };

        if (formData.approved_status === 'on_leave') {
            payload.leave_type = formData.leave_type;
            payload.approved_check_in_time = null;
            payload.approved_check_out_time = null;
        } else {
            payload.leave_type = null;
            if (formData.check_in_time) {
                payload.approved_check_in_time = `${dateVal} ${formData.check_in_time}:00`;
            } else {
                payload.approved_check_in_time = null;
            }
            if (formData.check_out_time) {
                payload.approved_check_out_time = `${dateVal} ${formData.check_out_time}:00`;
            } else {
                payload.approved_check_out_time = null;
            }
        }

        onSubmit(record.id, payload);
    };

    const isFormValid = () => {
        if (!formData.approved_status) return false;
        if (formData.approved_status === 'on_leave' && !formData.leave_type) return false;
        if (formData.approved_status !== 'on_leave' && !formData.check_in_time && !formData.check_out_time) return false;
        return true;
    };

    return (
        <AppModal
            guideId="attendance-regularization/detail.review"
            show={show}
            onHide={onHide}
            title="Review Regularization Request"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Save Decision"
            submitting={submitting}
            submitDisabled={!isFormValid()}
        >
            <Row className="g-3">
                <Col md={12} {...guideAnchor('attendance-regularization/detail.review.field.approved_status')}>
                    <UniversalSearchableDropdown
                        label="Approved Status"
                        options={attendanceChoices}
                        value={formData.approved_status}
                        onChange={(e) => handleChange('approved_status', e.target.value)}
                        placeholder="Select Status"
                        showIcon={false}
                        required
                        isClearable={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {formData.approved_status === 'on_leave' ? (
                    <Col md={12} {...guideAnchor('attendance-regularization/detail.review.field.leave_type')}>
                        <UniversalSearchableDropdown
                            label="Leave Type"
                            options={leaveTypes}
                            value={formData.leave_type}
                            onChange={(e) => handleChange('leave_type', e.target.value)}
                            placeholder="Select Leave Type"
                            showIcon={false}
                            required
                            isClearable={false}
                            valueKey="id"
                            labelKey="leave_type"
                        />
                    </Col>
                ) : (
                    <>
                        <Col md={6} {...guideAnchor('attendance-regularization/detail.review.field.check_in_time')}>
                            <Form.Group>
                                <Form.Label>Approved Check-in Time</Form.Label>
                                <Form.Control
                                    type="time"
                                    value={formData.check_in_time}
                                    onChange={(e) => handleChange('check_in_time', e.target.value)}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6} {...guideAnchor('attendance-regularization/detail.review.field.check_out_time')}>
                            <Form.Group>
                                <Form.Label>Approved Check-out Time</Form.Label>
                                <Form.Control
                                    type="time"
                                    value={formData.check_out_time}
                                    onChange={(e) => handleChange('check_out_time', e.target.value)}
                                />
                            </Form.Group>
                        </Col>
                    </>
                )}

                <Col md={12} {...guideAnchor('attendance-regularization/detail.review.field.reviewer_comments')}>
                    <Form.Group>
                        <Form.Label>Reviewer Comments</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Enter review or approval comments"
                            value={formData.reviewer_comments}
                            onChange={(e) => handleChange('reviewer_comments', e.target.value)}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditEmployeeRegularizationModal;
