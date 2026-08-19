'use client';

import React from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EducationTab = ({ employee }) => {
    if (!employee) return null;

    return (
        <>
            {employee.educational_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Highest Degree</label>
                            <p className="mb-0">
                                <span className="badge bg-primary text-white fs-12 px-2 py-1">
                                    {employee.educational_information.employee_highest_achieved_degree || 'Not Provided'}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Institution Name</label>
                            <p className="mb-0">{employee.educational_information.employee_highest_achieving_institution_name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Available Certificates</label>
                            <div className="d-flex flex-wrap gap-2">
                                {[
                                    { key: 'employee_psc_certificate', label: 'PSC Certificate' },
                                    { key: 'employee_jsc_certificate', label: 'JSC Certificate' },
                                    { key: 'employee_ssc_certificate', label: 'SSC Certificate' },
                                    { key: 'employee_hsc_certificate', label: 'HSC Certificate' },
                                    { key: 'employee_diploma_certificate', label: 'Diploma Certificate' },
                                    { key: 'employee_bachelor_certificate', label: 'Bachelor Certificate' },
                                    { key: 'employee_master_certificate', label: 'Master Certificate' },
                                    { key: 'employee_phd_certificate', label: 'PhD Certificate' }
                                ].map(cert => {
                                    if (employee.educational_information[cert.key]) {
                                        return (
                                            <span key={cert.key} className="badge bg-success text-white fs-12 px-2 py-1">
                                                <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                {cert.label}
                                            </span>
                                        );
                                    }
                                    return null;
                                })}
                                {![
                                    'employee_psc_certificate', 'employee_jsc_certificate', 'employee_ssc_certificate', 'employee_hsc_certificate', 'employee_diploma_certificate',
                                    'employee_bachelor_certificate', 'employee_master_certificate', 'employee_phd_certificate'
                                ].some(key => employee.educational_information[key]) && (
                                        <span className="text-muted">No certificates uploaded</span>
                                    )}
                            </div>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Educational information has not been provided for this employee.
                </Alert>
            )}
        </>
    );
};

export default EducationTab;
