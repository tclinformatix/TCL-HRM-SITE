'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Alert, Nav, Spinner
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BackToSetupLink from '../accounting-configuration/shared/BackToSetupLink';

// Import tab components
import JournalTab from './components/JournalTab';
import LoadingComponent from '@/components/LoadingComponent';

const JournalTypeManagementPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('voucher-type-management', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAuditView: hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // State Management
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Helper function to show alerts
    const showAlert = (message, type) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    // Permission loading check
    if (permissionsLoading) {
        return (
            <LoadingComponent subName="Accounting" title="Voucher Type Management" message='Checking Permissions ...' />
        );
    }

    return (
        <PageAccessGuard featureName="voucher-type-management" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Voucher Types" />

                <BackToSetupLink />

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
                                <JournalTab
                                    uiPermissions={uiPermissions}
                                    showAlert={showAlert}
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default JournalTypeManagementPage;