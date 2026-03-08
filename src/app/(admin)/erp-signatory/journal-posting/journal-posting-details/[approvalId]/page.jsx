"use client";

import { useState, useCallback, useMemo } from "react";
import { Row, Col, Card, CardBody, Alert } from "react-bootstrap";
import LoadingComponent from "@/components/LoadingComponent";
import PageTitle from "@/components/PageTitle";
import PageAccessGuard from "@/components/PageAccessGuard";
import { usePagePermissions } from "@/hooks/usePermissions";
import { useRouter, useParams } from "next/navigation";

const JournalPostingDetails = () => {
    const {approvalId} = useParams();
    const router = useRouter();

    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'journal-posting', ['view', 'create', 'update', 'delete', 'audit_view']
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

    const dismissAlert = useCallback(() => setAlert({ show: false, message: '', type: '' }), []);


    const handleBack = useCallback(()=>{
        router.replace('/erp-signatory/journal-posting');
    }, [router]);

    if(!approvalId) 
        return <LoadingComponent subName="ERP Signatory" title="Journal Posting" message="Invalid Journal..." />;
    
    return (
        <PageAccessGuard featureName="journal-posting" requiredAction="view">
            <>
                <PageTitle subName="ERP Signatory" title="Journal Posting Details" />

                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert
                                variant={alert.type}
                                dismissible
                                onClose={dismissAlert}
                            >
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="p-0">

                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    )
}

export default JournalPostingDetails;