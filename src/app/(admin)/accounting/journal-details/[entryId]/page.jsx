"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { Card, CardBody, Col, Row, Alert } from "react-bootstrap";
import PageTitle from "@/components/PageTitle";
import PageAccessGuard from "@/components/PageAccessGuard";
import LoadingComponent from "@/components/LoadingComponent";
import { usePageSetup } from "../../journal-entry/utils/usePageSetup";
import JournalDetailsTab from "./component/JournalDetailsTab";

const JournalDetailsPage = () => {
    const { entryId } = useParams();
    const searchParams = useSearchParams();
    const companyId = searchParams.get('comp') || null;
    const actionId = searchParams.get('action') || null;
    const router = useRouter();

    const { uiPermissions, permissionsLoading, alert, showAlert, dismissAlert } = usePageSetup();

    const handleBack = useCallback(() => {
        router.replace(`${companyId ? "/accounting/journal-entry" : "/erp-signatory/journal-posting"}`);
    }, []);

    // Guard: if somehow params are missing
    if (!entryId) {
        return (
            <>
                <Button variant="outline-secondary" size="sm" onClick={handleBack}>
                    <IconifyIcon icon="solar:arrow-left-broken" className="me-1" /> Back
                </Button>
                <LoadingComponent subName="Accounting" title="Journal Voucher Details" message="Invalid entry..." />
            </>
        );
    }

    return (
        <PageAccessGuard featureName="journal-entry" requiredAction="view">
            <>
                <PageTitle subName="Accounting" title="Journal Voucher Details" />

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
                                <JournalDetailsTab
                                    uiPermissions={uiPermissions}
                                    entryId={entryId}
                                    compId={companyId}
                                    actionId={actionId}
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

export default JournalDetailsPage;