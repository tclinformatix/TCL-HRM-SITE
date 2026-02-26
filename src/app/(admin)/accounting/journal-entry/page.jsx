'use client';

import PageTitle from '@/components/PageTitle';
import { Card, CardBody, Col, Row, Alert } from 'react-bootstrap';
import { useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import JournalEntryTab from './components/JournalEntryTab';
import LoadingComponent from '@/components/LoadingComponent';

const JournalManagementPage = () => {
    const router = useRouter();

    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'journal-entry', ['view', 'create', 'update', 'delete', 'audit_view']
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission('view'),
        canCreate:    hasPermission('create'),
        canUpdate:    hasPermission('update'),
        canDelete:    hasPermission('delete'),
        canAuditView: hasPermission('audit_view'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const showAlert = useCallback((message, type = 'success') => {
        setAlert({ show: true, message, type });
        const t = setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
        return () => clearTimeout(t);
    }, []);

    // ── On row click: navigate to lines page with IDs in URL ────────────────
    const handleRecordClick = useCallback((entryId, companyId) => {
        window.open(
            `/accounting/journal-entry/lines/${entryId}/${companyId}`,
            '_blank'
        );
    }, []);

    if (permissionsLoading) {
        return <LoadingComponent subName="Accounting" title="Journal Entry" message="Checking permissions..." />;
    }

    return (
        <PageAccessGuard featureName="journal-entry" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Journal Entry" />

                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible
                                onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="p-0">
                                <JournalEntryTab
                                    uiPermissions={uiPermissions}
                                    showAlert={showAlert}
                                    onRecordClick={handleRecordClick}
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default JournalManagementPage;