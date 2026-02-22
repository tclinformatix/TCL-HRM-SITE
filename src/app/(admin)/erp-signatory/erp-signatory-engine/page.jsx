"use client";

import { useEffect, useMemo, useState } from "react";
import { usePagePermissions } from "@/hooks/usePermissions";
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Dropdown, Spinner, Badge, Table } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import LoadingComponent from "@/components/LoadingComponent";
import { signatoryEngineApi, signatoryUtilsApi } from "./components/erpSignatoryApi";
import EngineViewTable from "./components/EngineViewTable";

const SignatoryEngine = () => {
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('erp-signatory-engine', ['view', 'create', 'update', 'delete', 'audit_view']);

    const uiPermissions = useMemo(()=>({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAuditView: hasPermission('audit_view'),
        isSuperUser
    }), [hasAnyPermission, isSuperUser]);

    const [companies, setCompanies] = useState([]);
    const [contents, setContents] = useState([]);
    const [engineRecords, setEngineRecords] = useState([]);
    const [selectedRecord, setSelectedRecord] = useState();
    const [messageData, setMessageData] = useState({show: false, message: '', type:''});

    // Event Handler
    const showMessage = (message, type) => {
        setMessageData({show: true, message, type});
        setTimeout(() => setMessageData({show: false, message: '', type: ''}), 3000)
    }

    useEffect(()=>{
        console.log("useEffect Called");

        const fetchData = async ()=> {
            const getData = await signatoryEngineApi.getData();
            setEngineRecords(getData);
        }
        const fetchUtils = async ()=>{
            const getData = await signatoryUtilsApi.getUtils();
            if(getData && getData.companies && isArray(getData.companies)) setCompanies(getData.companies);
            if(getData && getData.contents && isArray(getData.contents)) setContents(getData.contents);
        }
        fetchData();
        fetchUtils();
    }, []);

    // Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <LoadingComponent pageTitle="Signatory Engine" pageSubName="Signatory Engine" message="Checking permissions..."/>
            </>
        );
    }

    // Main Page
    return (
        <PageAccessGuard featureName="erp-signatory-engine" requiredAction="view">
            <>
                <PageTitle subName="Signatory" title="Signatory Engine" />
                {messageData.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={messageData.type} dismissible onClose={() => setMessageData({ show: false, message: '', type: '' })}>
                                {messageData.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="mb-3 text-end gap-2 d-flex justify-content-end">
                                    {uiPermissions.canCreate && (
                                        <Button
                                            variant="primary"
                                            onClick={()=>{}}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Create Engine
                                        </Button>
                                    )}
                                    {uiPermissions.canAuditView && (
                                        <Button
                                            variant="secondary"
                                            onClick={()=>{}}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Modal History
                                        </Button>
                                    )}
                                </div>

                                {/* Filters */}
                            </CardHeader>
                            <CardBody>
                                <EngineViewTable/>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
                
            </>
        </PageAccessGuard>
    )
}

export default SignatoryEngine;