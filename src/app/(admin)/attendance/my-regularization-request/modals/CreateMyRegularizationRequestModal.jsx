import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { myRegularizationRequestApi } from '../utils/myRegularizationRequestApi';
import formatDate from '@/utils/formatDate';

const CreateMyRegularizationRequestModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        date: '',
        requested_status: '',
        leave_type: '',
        check_in_time: '',
        check_out_time: '',
        reason: '',
    });

    const [attendanceRecord, setAttendanceRecord] = useState(null);
    const [fetchingAttendance, setFetchingAttendance] = useState(false);
    const [attendanceError, setAttendanceError] = useState('');

    const [attendanceChoices, setAttendanceChoices] = useState([]);
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [loadingUtils, setLoadingUtils] = useState(false);

    // Fetch static utilities (attendance status choices)
    useEffect(() => {
        if (show) {
            setLoadingUtils(true);
            myRegularizationRequestApi.getUtils({ static: 'true' })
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

    // Fetch leave types when company is selected
    useEffect(() => {
        const companyId = formData.company || preselectedCompany;
        if (show && companyId) {
            myRegularizationRequestApi.getUtils({ companyId, leave: 'true' })
                .then((res) => {
                    if (res && res.leave && res.leave.results) {
                        setLeaveTypes(res.leave.results);
                    }
                })
                .catch((err) => {
                    console.error('Failed to fetch leave types', err);
                });
        }
    }, [show, formData.company, preselectedCompany]);

    // Reset form data on show
    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                date: '',
                requested_status: '',
                leave_type: '',
                check_in_time: '',
                check_out_time: '',
                reason: '',
            });
            setAttendanceRecord(null);
            setAttendanceError('');
            setFetchingAttendance(false);
        }
    }, [show, preselectedCompany]);

    // Fetch attendance when date is selected
    useEffect(() => {
        const companyId = formData.company || preselectedCompany;
        if (show && companyId && formData.date) {
            setFetchingAttendance(true);
            setAttendanceError('');
            setAttendanceRecord(null);

            myRegularizationRequestApi.fetchAttendance(companyId, formData.date)
                .then((record) => {
                    setAttendanceRecord(record);
                    
                    // Helper to extract time HH:mm from ISO
                    const extractTime = (isoStr) => {
                        if (!isoStr) return '';
                        const dateObj = new Date(isoStr);
                        if (isNaN(dateObj)) return '';
                        const hh = String(dateObj.getHours()).padStart(2, '0');
                        const mm = String(dateObj.getMinutes()).padStart(2, '0');
                        return `${hh}:${mm}`;
                    };

                    setFormData((prev) => ({
                        ...prev,
                        requested_status: record.status || '',
                        check_in_time: extractTime(record.check_in_time),
                        check_out_time: extractTime(record.check_out_time),
                    }));
                })
                .catch((err) => {
                    setAttendanceError(err.message || 'No attendance record found for the selected date.');
                })
                .finally(() => {
                    setFetchingAttendance(false);
                });
        }
    }, [show, formData.date, formData.company, preselectedCompany]);

    const handleChange = (field, val) => {
        setFormData((prev) => ({
            ...prev,
            [field]: val,
            ...(field === 'requested_status' && val !== 'on_leave' ? { leave_type: '' } : {}),
            ...(field === 'requested_status' && val === 'on_leave' ? { check_in_time: '', check_out_time: '' } : {}),
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!attendanceRecord) return;

        const payload = {
            attendance_record_id: attendanceRecord.id,
            date: formData.date,
            reason: formData.reason,
            requested_status: formData.requested_status,
        };

        if (formData.requested_status === 'on_leave') {
            payload.leave_type = formData.leave_type;
            payload.requested_check_in_time = null;
            payload.requested_check_out_time = null;
        } else {
            if (formData.check_in_time) {
                payload.requested_check_in_time = `${formData.date} ${formData.check_in_time}:00`;
            }
            if (formData.check_out_time) {
                payload.requested_check_out_time = `${formData.date} ${formData.check_out_time}:00`;
            }
        }

        onSubmit(payload);
    };

    const isFormValid = () => {
        if (!attendanceRecord) return false;
        if (!formData.date) return false;
        if (!formData.requested_status) return false;
        if (formData.requested_status === 'on_leave' && !formData.leave_type) return false;
        if (formData.requested_status !== 'on_leave' && !formData.check_in_time && !formData.check_out_time) return false;
        return true;
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="New Regularization Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Submit Request"
            submitting={submitting}
            submitDisabled={!isFormValid() || fetchingAttendance}
        >
            <Row className="g-3">
                {companies.length > 0 && (
                    <Col md={6}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => handleChange('company', e.target.value)}
                            disabled
                        />
                    </Col>
                )}

                <Col md={6}>
                    <Form.Group>
                        <Form.Label>Date <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                            type="date"
                            value={formData.date}
                            onChange={(e) => handleChange('date', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                {fetchingAttendance && (
                    <Col md={12} className="text-center py-2">
                        <Spinner animation="border" size="sm" variant="primary" />
                        <span className="ms-2 text-muted fs-13">Fetching attendance record...</span>
                    </Col>
                )}

                {attendanceError && (
                    <Col md={12}>
                        <Alert variant="danger" className="mb-0 fs-13 py-2 border-0">
                            {attendanceError}
                        </Alert>
                    </Col>
                )}

                {attendanceRecord && (
                    <Col md={12}>
                        <Alert variant="info" className="mb-0 fs-13 py-2 border-0">
                            <strong>Current Attendance:</strong> {attendanceRecord.employee_name} ({attendanceRecord.employee})<br />
                            <strong>Status:</strong> <span className="text-capitalize">{attendanceRecord.status || '—'}</span> | 
                            <strong> Check-in:</strong> {attendanceRecord.check_in_time ? formatDate(attendanceRecord.check_in_time, '—', true) : '—'} | 
                            <strong> Check-out:</strong> {attendanceRecord.check_out_time ? formatDate(attendanceRecord.check_out_time, '—', true) : '—'}
                        </Alert>
                    </Col>
                )}

                {attendanceRecord && (
                    <>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Requested Status <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={formData.requested_status}
                                    onChange={(e) => handleChange('requested_status', e.target.value)}
                                    required
                                >
                                    <option value="">Select Status</option>
                                    {attendanceChoices.map((choice) => (
                                        <option key={choice.value} value={choice.value}>
                                            {choice.label}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        {formData.requested_status === 'on_leave' ? (
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Leave Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={formData.leave_type}
                                        onChange={(e) => handleChange('leave_type', e.target.value)}
                                        required
                                    >
                                        <option value="">Select Leave Type</option>
                                        {leaveTypes.map((type) => (
                                            <option key={type.id} value={type.id}>
                                                {type.leave_type}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        ) : (
                            <>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Requested Check-in Time</Form.Label>
                                        <Form.Control
                                            type="time"
                                            value={formData.check_in_time}
                                            onChange={(e) => handleChange('check_in_time', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label>Requested Check-out Time</Form.Label>
                                        <Form.Control
                                            type="time"
                                            value={formData.check_out_time}
                                            onChange={(e) => handleChange('check_out_time', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                            </>
                        )}

                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Reason</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Enter reason for regularization"
                                    value={formData.reason}
                                    onChange={(e) => handleChange('reason', e.target.value)}
                                />
                            </Form.Group>
                        </Col>
                    </>
                )}
            </Row>
        </AppModal>
    );
};

export default CreateMyRegularizationRequestModal;
