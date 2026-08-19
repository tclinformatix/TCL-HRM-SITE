'use client';

import React from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ExperienceTab = ({ employee }) => {
    if (!employee) return null;

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Provided';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    return (
        <>
            {employee.work_experience ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Previous Organization</label>
                            <p className="mb-0">{employee.work_experience.Employee_Previous_Organization_Name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Previous Designation</label>
                            <p className="mb-0">{employee.work_experience.employee_previous_organization_designation || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Joining Date</label>
                            <p className="mb-0">{formatDate(employee.work_experience.employee_previous_organization_joining_date)}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Leaving Date</label>
                            <p className="mb-0">{formatDate(employee.work_experience.employee_previous_organization_leaving_date)}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Experience Certificate</label>
                            <p className="mb-0">
                                {employee.work_experience.employee_previous_organization_experience_certificate ? (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                        Available
                                    </span>
                                ) : (
                                    <span className="text-muted">Not Available</span>
                                )}
                            </p>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Work experience information has not been provided for this employee.
                </Alert>
            )}
        </>
    );
};

export default ExperienceTab;
