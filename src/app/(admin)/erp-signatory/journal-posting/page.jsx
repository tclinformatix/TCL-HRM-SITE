"use client";

import { useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import { Alert, Row, Col, Card, CardBody } from 'react-bootstrap';
import PageTitle from '@/components/PageTitle';
import JournalApprovalTab from './components/JournalApprovalTab';

const JournalPostingPage = () => {
    const searchParams = useSearchParams();
    const initialApprovalId = searchParams.get('approval_id')
        ? Number(searchParams.get('approval_id'))
        : null;

    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'journal-posting', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission('view'),
        canCreate:    hasPermission('create'),
        canUpdate:    hasPermission('update'),
        canDelete:    hasPermission('delete'),
        canAuditView: hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    const showAlert = useCallback((message, type = 'success') => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        const t = setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
        return () => clearTimeout(t);
    }, []);

    const dismissAlert = useCallback(() => setAlert({ show: false, message: '', type: '' }), []);

    if (permissionsLoading) {
        return <LoadingComponent subName="ERP Signatory" title="Journal Posting" message="Checking permissions..." />;
    }

    return (
        <PageAccessGuard featureName="journal-posting" requiredAction="view">
            <>
                <PageTitle subName="ERP Signatory" title="Journal Posting" />
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={dismissAlert}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="p-0">
                                <JournalApprovalTab
                                    uiPermissions={uiPermissions}
                                    showAlert={showAlert}
                                    initialApprovalId={initialApprovalId}
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default JournalPostingPage;