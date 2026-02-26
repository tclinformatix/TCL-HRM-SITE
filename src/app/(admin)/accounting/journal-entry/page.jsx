'use client';

import PageTitle from '@/components/PageTitle';
import {
    Card, CardBody, CardHeader, Col, Row, Alert
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

// Import tab components
import JournalEntryTab from './components/JournalEntryTab';
import JournalLinesTab from './components/JournalLinesTab';
import LoadingComponent from '@/components/LoadingComponent';

const JournalManagementPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('journal-entry', ['view', 'create', 'update', 'delete', 'audit_view']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAuditView: hasPermission('audit_view'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // Data State
    const [activeEntryId, setActiveEntryId] = useState(null);
    const [selectedCompId, setSelectedCompId] = useState(null);

    // State Management
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper function to show alerts
    const showAlert = (message, type = 'success') => {
        setAlert({ show: true, message, type });
        const t = setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
        return () => clearTimeout(t);
    };

    // Permission loading check
    if (permissionsLoading) {
        return (
            <LoadingComponent subName="Accounting" title="Journal Entry" message="Checking permissions ..." />
        );
    }

    return (
        <PageAccessGuard featureName="journal-entry" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Journal Entry" />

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
                            <CardBody className="p-0">
                                {activeEntryId && selectedCompId ? 
                                <JournalLinesTab
                                    entryId = {activeEntryId}
                                    onBack = {()=>{
                                        setActiveEntryId(null);
                                        setSelectedCompId(null);
                                    }}
                                    showAlert={showAlert}
                                />
                                :<JournalEntryTab
                                    uiPermissions={uiPermissions}
                                    showAlert={showAlert}
                                    onRecordClick={(record, comp) => {
                                        setActiveEntryId(record);
                                        setSelectedCompId(comp);
                                        console.log(record, comp)
                                    }}
                                />}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default JournalManagementPage;