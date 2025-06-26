'use client';

import { useState, useEffect } from 'react';
import { Card, CardBody, Col, Row, Alert, Button } from 'react-bootstrap';
import PageAccessGuard from '@/components/PageAccessGuard';

// Try to import PageTitle, fallback to simple component if not available
let PageTitle;
try {
    PageTitle = require('@/components/PageTitle').default;
} catch {
    PageTitle = ({ subName, title }) => (
        <div className="row mb-4">
            <div className="col-12">
                <nav aria-label="breadcrumb">
                    <ol className="breadcrumb">
                        <li className="breadcrumb-item text-muted">{subName}</li>
                        <li className="breadcrumb-item active">{title}</li>
                    </ol>
                </nav>
                <h1 className="h3 mb-0">{title}</h1>
            </div>
        </div>
    );
}

// Try to import IconifyIcon, fallback to Bootstrap icons
let IconifyIcon;
try {
    IconifyIcon = require('@/components/wrappers/IconifyIcon').default;
} catch {
    IconifyIcon = ({ icon, className = '' }) => {
        // Map common Iconify icons to Bootstrap icons
        const iconMap = {
            'solar:people-broken': 'bi bi-people',
            'solar:refresh-broken': 'bi bi-arrow-clockwise',
            'solar:danger-circle-broken': 'bi bi-exclamation-triangle',
            'solar:check-circle-broken': 'bi bi-check-circle',
            'solar:info-circle-broken': 'bi bi-info-circle',
            'solar:settings-broken': 'bi bi-gear',
            'solar:shield-user-broken': 'bi bi-shield-check',
        };
        const bootstrapIcon = iconMap[icon] || 'bi bi-circle';
        return <i className={`${bootstrapIcon} ${className}`}></i>;
    };
}

// Import the Enhanced LeaveSignatory component
import LeaveSignatoryComponent from './components/LeaveSignatory';

const LeaveSignatoryPage = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    // Handle authentication check with proper SSR handling
    useEffect(() => {
        const checkAuth = () => {
            try {
                if (typeof window !== 'undefined') {
                    const token = localStorage.getItem('access_token');
                    if (token) {
                        setIsAuthenticated(true);
                    } else {
                        setError('Please log in to access this page');
                    }
                }
            } catch (error) {
                console.error('Auth check error:', error);
                setError('Authentication error');
            } finally {
                setLoading(false);
            }
        };

        // Small delay to ensure client-side mounting
        const timeout = setTimeout(checkAuth, 100);
        return () => clearTimeout(timeout);
    }, []);

    // Loading state
    if (loading) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Signatory Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading signatory management...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // Error state
    if (error) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Signatory Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <IconifyIcon icon="solar:danger-circle-broken" className="fs-48 text-danger mb-3" />
                                <h5 className="text-danger">Access Error</h5>
                                <p className="text-muted mb-3">{error}</p>
                                <Button variant="primary" onClick={() => window.location.reload()}>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Reload Page
                                </Button>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // Not authenticated state
    if (!isAuthenticated) {
        return (
            <>
                <PageTitle subName="Leave Management" title="Leave Signatory Management" />
                <Row>
                    <Col xl={12}>
                        <Alert variant="warning" className="text-center">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Please log in to access the leave signatory management system.
                        </Alert>
                    </Col>
                </Row>
            </>
        );
    }

    // Main content
    return (
        <PageAccessGuard featureName="leave-signatory" requiredAction="view">
            <div className="container-fluid">
                <PageTitle subName="Leave Management" title="Leave Signatory Management" />

                {/* Enhanced Info Alert */}
                <Row>
                    <Col xl={12}>
                        <Alert variant="info" className="d-flex align-items-start border-0 bg-info bg-opacity-10">
                            <div className="avatar-sm bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 mt-1">
                                <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18" />
                            </div>
                            <div>
                                <h6 className="text-info mb-2">Leave Signatory Management System</h6>
                                <p className="text-info mb-0">
                                    Define and manage approval hierarchy for leave requests across your organization.
                                    Create multi-layered approval workflows with specific signatory assignments for
                                    each leave policy, ensuring proper authorization and compliance with company policies.
                                </p>
                                <div className="d-flex gap-3 mt-3">
                                    <div className="d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:people-broken" className="text-primary fs-16" />
                                        <small className="text-info">Manage signatories</small>
                                    </div>
                                    <div className="d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:settings-broken" className="text-success fs-16" />
                                        <small className="text-info">Configure layers</small>
                                    </div>
                                    <div className="d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:shield-user-broken" className="text-warning fs-16" />
                                        <small className="text-info">Control approvals</small>
                                    </div>
                                </div>
                            </div>
                        </Alert>
                    </Col>
                </Row>

                <Row>
                    <Col xl={12}>
                        <LeaveSignatoryComponent />
                    </Col>
                </Row>
            </div>
        </PageAccessGuard>
    );
};

export default LeaveSignatoryPage;