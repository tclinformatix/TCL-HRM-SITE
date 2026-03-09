'use client';

import PageTitle from '@/components/PageTitle';
import { Card, CardBody, Col, Row, Alert } from 'react-bootstrap';
import { useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import JournalEntryTab from './components/JournalEntryTab';
import LoadingComponent from '@/components/LoadingComponent';
import { usePageSetup } from './utils/usePageSetup';

const JournalManagementPage = () => {
    const router = useRouter();

    const { uiPermissions, permissionsLoading, alert, showAlert, dismissAlert } = usePageSetup();

    // ── On row click: navigate to lines page with IDs in URL ────────────────
    const handleRecordClick = useCallback((entryId, companyId) => {
        window.open(
            `/accounting/journal-details/${entryId}/?comp=${companyId}`,
            '_blank'
        );
    }, []);

    if (permissionsLoading) {
        return <LoadingComponent subName="Accounting" title="Journal Voucher" message="Checking permissions..." />;
    }

    return (
        <PageAccessGuard featureName="journal-entry" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Journal Voucher" />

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