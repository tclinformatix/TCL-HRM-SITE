'use client';

import PageTitle from '@/components/PageTitle';
import { Card, CardBody, Col, Row, Alert } from 'react-bootstrap';
import { useState, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/PageAccessGuard';
import JournalLinesTab from '../../../components/JournalLinesTab';
import LoadingComponent from '@/components/LoadingComponent';
import { usePagePermissions } from '@/hooks/usePermissions';


const JournalLinesPage = () => {
    const { entryId, companyId } = useParams();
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

    const handleBack = useCallback(() => {
        router.replace('/accounting/journal-entry');
    }, []);

    // Guard: if somehow params are missing
    if (!entryId || !companyId) {
        return <LoadingComponent subName="Accounting" title="Journal Lines" message="Invalid entry..." />;
    }

    return (
        <PageAccessGuard featureName="journal-entry" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Journal Lines" />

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
                                <JournalLinesTab
                                    uiPermissions={uiPermissions}
                                    entryId={entryId}
                                    compId={companyId}
                                    onBack={handleBack}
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

export default JournalLinesPage;
