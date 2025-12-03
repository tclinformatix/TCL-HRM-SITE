'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Alert, Nav, Spinner
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

// Import tab components
import JournalTab from './components/JournalTab';
import JournalEntryTab from './components/JournalEntryTab';

const JournalManagementPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('journal-management', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // State Management
    const [activeTab, setActiveTab] = useState('journal');
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper function to show alerts
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    // Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Accounting" title="Journal Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Checking permissions...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="journal-management" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Journal Management" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <Nav variant="tabs">
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'journal'}
                                            onClick={() => setActiveTab('journal')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:book-broken" className="me-1" />
                                            Journals
                                        </Nav.Link>
                                    </Nav.Item>
                                    <Nav.Item>
                                        <Nav.Link
                                            active={activeTab === 'entry'}
                                            onClick={() => setActiveTab('entry')}
                                            className="cursor-pointer"
                                        >
                                            <IconifyIcon icon="solar:document-add-broken" className="me-1" />
                                            Journal Entries
                                        </Nav.Link>
                                    </Nav.Item>
                                </Nav>
                            </CardHeader>

                            <CardBody className="p-0">
                                {/* Render active tab */}
                                {activeTab === 'journal' && (
                                    <JournalTab
                                        uiPermissions={uiPermissions}
                                        showAlert={showAlert}
                                    />
                                )}
                                {activeTab === 'entry' && (
                                    <JournalEntryTab
                                        uiPermissions={uiPermissions}
                                        showAlert={showAlert}
                                    />
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default JournalManagementPage;