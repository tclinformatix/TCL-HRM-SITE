'use client';

import React from 'react';
import { Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import Button from '@/components/ui/AppButton';

export const AccessDenied = ({
    featureName = 'this feature',
    requiredAction = 'view',
    onRetry = null,
    showRetry = true,
}) => {
    return (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
            <Card className="border-0 shadow-sm" style={{ maxWidth: '500px', width: '100%' }}>
                <CardBody className="text-center py-5 px-4">
                    <div className="mb-3 text-danger">
                        <IconifyIcon icon="solar:shield-warning-broken" className="fs-56" />
                    </div>
                    <h4 className="text-danger fw-bold mb-2">Access Denied</h4>
                    <p className="text-muted mb-3 fs-14">
                        You do not have permission to {requiredAction} <strong>{featureName}</strong>.
                    </p>
                    <div className="text-muted mb-4 fs-12">
                        <span className="badge bg-danger-subtle text-danger px-2 py-1">
                            Required Action: {requiredAction}
                        </span>
                    </div>
                    {showRetry && onRetry && (
                        <Button variant="outline-primary" size="sm" onClick={onRetry} className="d-inline-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:refresh-broken" />
                            <span>Check Permission Again</span>
                        </Button>
                    )}
                </CardBody>
            </Card>
        </div>
    );
};

export default AccessDenied;
