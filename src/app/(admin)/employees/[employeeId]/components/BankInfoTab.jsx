'use client';

import React from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const BankInfoTab = ({ employee }) => {
    if (!employee) return null;

    return (
        <>
            {employee.bank_information ? (
                <Row>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Bank Name</label>
                            <p className="mb-0">{employee.bank_information.bank_name}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Branch Name</label>
                            <p className="mb-0">{employee.bank_information.branch_name}</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Account Number</label>
                            <p className="mb-0">
                                <code className="bg-light text-dark p-1 rounded">
                                    {employee.bank_information.account_number}
                                </code>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Account Type</label>
                            <p className="mb-0">
                                <span className="badge bg-primary text-white fs-12 px-2 py-1">
                                    {employee.bank_information.account_type}
                                </span>
                            </p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Account Holder</label>
                            <p className="mb-0">{employee.bank_information.account_holder_name || 'Not Provided'}</p>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Bank Address</label>
                            <p className="mb-0">{employee.bank_information.bank_address || 'Not Provided'}</p>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Bank information has not been provided for this employee.
                </Alert>
            )}
        </>
    );
};

export default BankInfoTab;
