import React from 'react';
import { Card, CardBody, Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const LeaveBalanceTab = ({ company = '' }) => {
    return (
        <Card className="border shadow-none mt-3">
            <CardBody className="p-4">
                <div className="text-center py-5">
                    <div
                        className="avatar-lg rounded-circle bg-primary-subtle text-primary mx-auto d-flex align-items-center justify-content-center mb-3"
                        style={{ width: '64px', height: '64px' }}
                    >
                        <IconifyIcon icon="solar:wallet-money-broken" className="fs-32" />
                    </div>
                    <h5 className="fw-semibold text-dark mb-1">Leave Balance Overview</h5>
                    <p className="text-muted fs-13 mb-4" style={{ maxWidth: '420px', margin: '0 auto' }}>
                        {company
                            ? 'Your leave entitlement balances, utilized days, and remaining leaves will be available here.'
                            : 'Select a company above to view your leave balance details.'}
                    </p>

                    <Alert variant="info" className="d-inline-flex align-items-center gap-2 text-start py-2 px-3 fs-13 border-0 bg-info-subtle text-info">
                        <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0" />
                        <span>Leave balance synchronization is currently being connected. Switch to the <strong>My Requests</strong> tab to view and submit leave applications.</span>
                    </Alert>
                </div>
            </CardBody>
        </Card>
    );
};

export default LeaveBalanceTab;
