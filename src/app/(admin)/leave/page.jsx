// app/admin/business-company/leave/page.jsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Alert, Button } from 'react-bootstrap';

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
            'solar:add-circle-broken': 'bi bi-plus-circle',
            'solar:refresh-broken': 'bi bi-arrow-clockwise',
            'solar:magnifer-broken': 'bi bi-search',
            'solar:eye-broken': 'bi bi-eye',
            'solar:pen-2-broken': 'bi bi-pencil',
            'solar:trash-bin-minimalistic-2-broken': 'bi bi-trash',
            'solar:check-circle-broken': 'bi bi-check-circle',
            'solar:danger-circle-broken': 'bi bi-exclamation-triangle',
            'solar:document-broken': 'bi bi-file-text',
            'solar:document-text-broken': 'bi bi-file-text'
        };
        const bootstrapIcon = iconMap[icon] || 'bi bi-circle';
        return <i className={`${bootstrapIcon} ${className}`}></i>;
    };
}

// Import the LeavePolicyComponent
import LeavePolicyComponent from './components/LeavePolicyComponent';

const LeavePage = () => {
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
                <PageTitle subName="Leave Management" title="Leave Policy Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading leave policy management...</span>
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
                <PageTitle subName="Leave Management" title="Leave Policy Management" />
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
                <PageTitle subName="Leave Management" title="Leave Policy Management" />
                <Row>
                    <Col xl={12}>
                        <Alert variant="warning" className="text-center">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Please log in to access the leave policy management system.
                        </Alert>
                    </Col>
                </Row>
            </>
        );
    }

    // Main content
    return (
        <div className="container-fluid">
            <PageTitle subName="Leave Management" title="Leave Policy Management" />
            
            <Row>
                <Col xl={12}>
                    <LeavePolicyComponent />
                </Col>
            </Row>
        </div>
    );
};

export default LeavePage;