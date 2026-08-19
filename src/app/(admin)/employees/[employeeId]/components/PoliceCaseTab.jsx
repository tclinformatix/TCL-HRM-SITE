'use client';

import React from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const PoliceCaseTab = ({ employee }) => {
    if (!employee) return null;

    return (
        <>
            {employee.police_case_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Police Case History</label>
                            <p className="mb-0">
                                <span className={`badge fs-12 px-2 py-1 ${employee.police_case_information.police_case_history ?
                                    'bg-warning text-dark' : 'bg-success text-white'
                                    }`}>
                                    {employee.police_case_information.police_case_history ? 'Yes' : 'No'}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Case Description</label>
                            <p className="mb-0">
                                {employee.police_case_information.police_case_description || 'No description provided'}
                            </p>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Police case information has not been provided for this employee.
                </Alert>
            )}
        </>
    );
};

export default PoliceCaseTab;
