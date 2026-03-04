'use client';

import PageTitle from '@/components/PageTitle';
import { Card, CardBody, Col, Row, Alert } from 'react-bootstrap';
import { useState, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/PageAccessGuard';
import JournalLinesTab from '../../../components/JournalLinesTab';
import LoadingComponent from '@/components/LoadingComponent';
import { usePageSetup } from '../../../utils/usePageSetup';

const JournalLinesPage = () => {
    const { entryId, companyId } = useParams();
    const router = useRouter();

    const { uiPermissions, permissionsLoading, alert, showAlert, dismissAlert } = usePageSetup();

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
