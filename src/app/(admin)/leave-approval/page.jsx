// leave-approval/page.jsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardBody, Col, Row, Alert, Button } from 'react-bootstrap';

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
        };
        const bootstrapIcon = iconMap[icon] || 'bi bi-circle';
        return <i className={`${bootstrapIcon} ${className}`}></i>;
    };
}

// Import the Leave Approval component
import LeaveApprovalComponent from './components/LeaveApproval';

const LeaveApprovalPage = () => {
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
                <PageTitle subName="Leave Management" title="Leave Approval Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading approval management...</span>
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
                <PageTitle subName="Leave Management" title="Leave Approval Management" />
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
                <PageTitle subName="Leave Management" title="Leave Approval Management" />
                <Row>
                    <Col xl={12}>
                        <Alert variant="warning" className="text-center">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Please log in to access the leave approval system.
                        </Alert>
                    </Col>
                </Row>
            </>
        );
    }

    // Main content
    return (
        <div className="container-fluid">
            <PageTitle subName="Leave Management" title="Leave Approval Management" />
            
            {/* Info Alert */}
            <Row>
                <Col xl={12}>
                    <Alert variant="info" className="d-flex align-items-start">
                        <IconifyIcon icon="solar:check-circle-broken" className="me-2 mt-1" />
                        <div>
                            <strong>Leave Approval System:</strong> Review and manage leave requests from employees. 
                            You can approve or reject leave applications based on your approval authority level. 
                            Use the filters to find specific requests and track approval status efficiently.
                        </div>
                    </Alert>
                </Col>
            </Row>
            
            <Row>
                <Col xl={12}>
                    <LeaveApprovalComponent />
                </Col>
            </Row>
        </div>
    );
};

export default LeaveApprovalPage;