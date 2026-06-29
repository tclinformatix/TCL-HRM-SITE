'use client';

import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import BoqModal from '../../components/BoqModal';
import { boqHeaderApi, projectApi } from './utils/boqDetailApi';
import { showToast } from '@/utils/toast';

import BoqInfoSection from './components/BoqInfoSection';
import BoqItemsSection from './components/BoqItemsSection';

const BoqItemsPage = () => {
    const { boqHeaderId } = useParams();
    const searchParams = useSearchParams();
    const companyId = searchParams.get('company_id');
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: itemsPermLoading, can: canBoqItems } = useModulePermissions('boq-items', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    const { loading: boqPermLoading, can: canBoqManagement } = useModulePermissions('boq-management', ['view', 'update']);

    const uiPermissions = useMemo(() => ({
        canCreate: canBoqItems?.create,
        canUpdate: canBoqItems?.update,
        canDelete: canBoqItems?.delete,
        canAuditView: canBoqItems?.auditView,
        canAuditViewModel: canBoqItems?.auditViewModel,
    }), [canBoqItems]);

    // ── Data ──────────────────────────────────────────────────────────────────
    const [data, setData] = useState(null);
    const [statuses, setStatuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [resolvedCompanyId, setResolvedCompanyId] = useState(companyId);

    const [showBoqModal, setShowBoqModal] = useState(false);
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Keep resolvedCompanyId in sync with valid query parameters
    useEffect(() => {
        if (companyId && companyId !== 'null') {
            setResolvedCompanyId(companyId);
        }
    }, [companyId]);

    // ── Alert ─────────────────────────────────────────────────────────────────
    const showAlert = useCallback((message, type) => {
        showToast(message, type);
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
                boqHeaderApi.getById(boqHeaderId),
                boqHeaderApi.getUtils({}),
            ]);
            setData(boqData);
            setStatuses(utilsData.boq_header_statuses || []);

            // Auto-resolve companyId if it is missing or "null"
            let compId = companyId;
            if (!compId || compId === 'null') {
                const projectCode = boqData?.project?.project_code;
                if (projectCode) {
                    try {
                        const projData = await projectApi.getById(projectCode);
                        const fetchedCompId = projData?.project_type?.company?.id;
                        if (fetchedCompId) {
                            compId = String(fetchedCompId);
                            setResolvedCompanyId(compId);

                            // Sync browser URL search parameters
                            const params = new URLSearchParams(searchParams.toString());
                            params.set('company_id', compId);
                            router.replace(`${window.location.pathname}?${params.toString()}`);
                        }
                    } catch (e) {
                        console.error('Failed to auto-resolve company ID from project details:', e);
                    }
                }
            } else {
                setResolvedCompanyId(compId);
            }
        } catch (err) {
            setError(err.message || 'Failed to load BOQ header data.');
        } finally {
            setLoading(false);
        }
    }, [boqHeaderId, companyId, searchParams, router]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleSaveBoq = async (formData) => {
        setSubmitting(true); setModalError('');
        try {
            await boqHeaderApi.update(data.id, formData);
            setShowBoqModal(false);
            await fetchData();
            showAlert('BOQ header updated successfully.', 'success');
        } catch (err) {
            setModalError(err.message || 'Failed to update BOQ header.');
        } finally {
            setSubmitting(false);
        }
    };

    // Flatten for BoqModal (edit mode expects top-level project_code etc.)
    const modalItem = useMemo(() => data ? {
        project_code: data.project?.project_code,
        project_name: data.project?.project_name,
        project_work_id: data.project_work?.project_work_id,
        project_work_name: data.project_work?.project_work_name,
        title: data.title,
        status: data.status,
    } : null, [data]);

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (itemsPermLoading || boqPermLoading) {
        return <LoadingComponent subName="BOQ Management" title="BOQ Items" message="Checking Permissions…" />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="boq-items" requiredAction="view">
            <>
                <PageTitle title="Bill Of Quotation (BOQ) Items" />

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
                    <>
                        <DetailsPageHeader
                            record={{
                                ...data,
                                name: data?.title,
                                code: data?.code,
                            }}
                            can={canBoqItems}
                            canUpdate={canBoqManagement?.update}
                            api={boqHeaderApi}
                            modelName="BOQ"
                            onBack={() => router.push(`/project-management/boq-management?company=${resolvedCompanyId}`)}
                            showDelete={false}
                            showHistory={false}
                            setIsEditing={(val) => {
                                if (val) {
                                    setModalError('');
                                    setShowBoqModal(true);
                                }
                            }}
                        />

                        <Row>
                            <Col xl={12}>
                                <BoqInfoSection data={data} />

                                <BoqItemsSection
                                    boqHeaderId={boqHeaderId}
                                    boqHeaderCode={data.code}
                                    companyId={resolvedCompanyId}
                                    project={data.project}
                                    projectWork={data.project_work}
                                    uiPermissions={uiPermissions}
                                    showAlert={showAlert}
                                />
                            </Col>
                        </Row>

                        <BoqModal
                            show={showBoqModal}
                            mode="edit"
                            item={modalItem}
                            onHide={() => { setShowBoqModal(false); setModalError(''); }}
                            onSave={handleSaveBoq}
                            submitting={submitting}
                            error={modalError}
                            statuses={statuses}
                        />
                    </>
                )}
            </>
        </PageAccessGuard>
    );
};

export default BoqItemsPage;
