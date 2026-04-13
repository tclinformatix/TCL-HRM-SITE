'use client';

import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import IconifyIcon      from '@/components/wrappers/IconifyIcon';
import PageTitle        from '@/components/PageTitle';
import PageAccessGuard  from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import { usePagePermissions } from '@/hooks/usePermissions';
import { erpStore } from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';

import BoqInfoSection  from './components/BoqInfoSection';
import BoqItemsSection from './components/BoqItemsSection';

const BoqItemsPage = () => {
    const { boqHeaderId } = useParams();
    const searchParams    = useSearchParams();
    const companyId       = searchParams.get('company_id');
    const router          = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: itemsPermLoading, hasPermission, isSuperUser } =
        usePagePermissions('boq-items', [
            'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
        ]);

    const uiPermissions = useMemo(() => ({
        canCreate:         hasPermission('create'),
        canUpdate:         hasPermission('update'),
        canDelete:         hasPermission('delete'),
        canAuditView:      hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
    }), [hasPermission, isSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

    const { loading: boqPermLoading, hasPermission: boqHasPermission, isSuperUser: boqIsSuperUser } =
        usePagePermissions('boq-management', ['view', 'update']);

    const canBoqUpdate = useMemo(
        () => boqHasPermission('update'),
        [boqHasPermission, boqIsSuperUser] // eslint-disable-line react-hooks/exhaustive-deps
    );

    // ── Data ──────────────────────────────────────────────────────────────────
    const [data,     setData]     = useState(null);
    const [statuses, setStatuses] = useState([]);
    const [loading,  setLoading]  = useState(true);
    const [error,    setError]    = useState('');

    // ── Alert ─────────────────────────────────────────────────────────────────
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const showAlert = useCallback((message, type) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert(a => ({ ...a, show: false })), 5000);
    }, []);

    // ── Tab title ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const code = data?.code ?? boqHeaderId;
        document.title = `BOQ Items - ${code} - NEXORA`;
        return () => { document.title = 'NEXORA'; };
    }, [data?.code, boqHeaderId]);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchData = useCallback(async () => {
        if (!boqHeaderId) return;
        setLoading(true); setError('');
        try {
            const [boqData, utilsData] = await Promise.all([
                erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqHeaderById.initiate(boqHeaderId),
                ).unwrap(),
                erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqHeaderUtils.initiate({}),
                ).unwrap(),
            ]);
            setData(boqData);
            setStatuses(utilsData.boq_header_statuses || []);
        } catch (err) {
            setError(err.message || 'Failed to load BOQ header data.');
        } finally {
            setLoading(false);
        }
    }, [boqHeaderId]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (itemsPermLoading || boqPermLoading) {
        return <LoadingComponent subName="BOQ Management" title="BOQ Items" message="Checking Permissions…" />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="boq-items" requiredAction="view">
            <>
                <PageTitle subName="BOQ Management" title="Bill Of Quotation (BOQ) Items" />

                {alert.show && (
                    <Row><Col xl={12}>
                        <Alert variant={alert.type} dismissible onClose={() => setAlert(a => ({ ...a, show: false }))}>
                            {alert.message}
                        </Alert>
                    </Col></Row>
                )}

                {error && (
                    <Row><Col xl={12}>
                        <Alert variant="danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                        </Alert>
                    </Col></Row>
                )}

                {loading && (
                    <LoadingComponent subName="BOQ Management" title="BOQ Items" message="Loading…" />
                )}

                {data && !loading && (
                    <Row>
                        <Col xl={12}>
                            <BoqInfoSection
                                data={data}
                                canUpdate={canBoqUpdate}
                                router={router}
                                statuses={statuses}
                                onRefresh={() => {
                                    fetchData();
                                    showAlert('BOQ header updated successfully.', 'success');
                                }}
                            />
                            
                            <BoqItemsSection
                                boqHeaderId={boqHeaderId}
                                boqHeaderCode={data.code}
                                companyId={companyId}
                                uiPermissions={uiPermissions}
                                showAlert={showAlert}
                            />
                        </Col>
                    </Row>
                )}
            </>
        </PageAccessGuard>
    );
};

export default BoqItemsPage;
