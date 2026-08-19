'use client';

import React from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const NationalityTab = ({ employee }) => {
    if (!employee) return null;

    return (
        <>
            {employee.nationality_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Nationality</label>
                            <p className="mb-0">
                                <span className="badge bg-info text-white fs-12 px-2 py-1">
                                    {employee.nationality_information.employee_nationality}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">National ID</label>
                            <p className="mb-0">{employee.nationality_information.employee_national_id || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Passport Number</label>
                            <p className="mb-0">{employee.nationality_information.employee_passport_number || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">SSN</label>
                            <p className="mb-0">{employee.nationality_information.employe_ssn || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Available Documents</label>
                            <div className="d-flex flex-wrap gap-2">
                                {employee.nationality_information.employee_national_id_scanned_copy && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:card-broken" className="me-1" />
                                        National ID Copy
                                    </span>
                                )}
                                {employee.nationality_information.employee_passport_scanned_copy && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:passport-broken" className="me-1" />
                                        Passport Copy
                                    </span>
                                )}
                                {employee.nationality_information.employee_other_nationality_document && (
                                    <span className="badge bg-success text-white fs-12 px-2 py-1">
                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                        Other Documents
                                    </span>
                                )}
                                {!employee.nationality_information.employee_national_id_scanned_copy &&
                                    !employee.nationality_information.employee_passport_scanned_copy &&
                                    !employee.nationality_information.employee_other_nationality_document && (
                                        <span className="text-muted">No documents uploaded</span>
                                    )}
                            </div>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Nationality information has not been provided for this employee.
                </Alert>
            )}
        </>
    );
};

export default NationalityTab;
