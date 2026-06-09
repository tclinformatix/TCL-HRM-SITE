'use client';

import PageTitle from '@/components/PageTitle';
import {
    Card, CardBody, Col, Row
} from 'react-bootstrap';
import { useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { showToast } from '@/utils/toast';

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

    // Helper function to show alerts
    const showAlert = (message, type) => {
        showToast(message, type);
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