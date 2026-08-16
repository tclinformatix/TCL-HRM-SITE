'use client';

import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Col, Row, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import { boqHeaderApi, projectApi } from './utils/boqDetailApi';
import { showToast } from '@/utils/toast';
import { openPdfPreview } from '@/utils/openPdfPreview';

import BoqInfoSection from './components/BoqInfoSection';
import BoqItemsSection from './components/BoqItemsSection';

const BoqItemsPage = () => {
    const { boqHeaderId } = useParams();
    const searchParams = useSearchParams();
    const companyId = searchParams.get('company_id');
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: itemsPermLoading, can: canBoqItems } = useModulePermissions('boq-items', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ]);

    const { loading: boqPermLoading, can: canBoqManagement } = useModulePermissions('boq-management', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
    ]);

    const uiPermissions = useMemo(() => ({
        canCreate: canBoqItems?.create,
        canUpdate: canBoqItems?.update,
        canDelete: canBoqItems?.delete,
        canAuditView: canBoqItems?.auditView,
        canAuditViewModel: canBoqItems?.auditViewModel,
        canExport: canBoqItems?.export,
        bulkUploadExcel: canBoqItems?.bulkUploadExcel,
        bulkUploadCsv: canBoqItems?.bulkUploadCsv,
        bulkUploadJson: canBoqItems?.bulkUploadJson,
        view: canBoqItems?.view,
    }), [canBoqItems]);

    // ── Data ──────────────────────────────────────────────────────────────────
    const [data, setData] = useState(null);
    const [statuses, setStatuses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [resolvedCompanyId, setResolvedCompanyId] = useState(companyId);

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({ title: '', status: 'draft' });
    const [submitting, setSubmitting] = useState(false);

    // Keep resolvedCompanyId in sync with valid query parameters
    useEffect(() => {
        if (companyId && companyId !== 'null') {
            setResolvedCompanyId(companyId);
        }
    }, [companyId]);


    // ── Tab title ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const code = data?.code ?? boqHeaderId;
        const updateTitle = () => {
            document.title = `NEXORA | BOQ Items - ${code}`;
        };
        updateTitle();
        const timer = setTimeout(updateTitle, 100);
        return () => clearTimeout(timer);
    }, [data?.code, boqHeaderId]);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchData = useCallback(async () => {
        if (!boqHeaderId) return;
        setLoading(true);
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
            showToast(err.message || 'Failed to load BOQ header data.', 'danger');
        } finally {
            setLoading(false);
        }
    }, [boqHeaderId, companyId, searchParams, router]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        if (data) {
            setFormData({
                title: data.title || '',
                status: data.status || 'draft',
            });
        }
    }, [data]);

    const handleFormChange = useCallback((key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    }, []);

    const handleExportBoqPdf = useCallback(() => {
        openPdfPreview({
            path: '/api/project-management/reports/boq-receipt/pdf/',
            query: { boq_header_id: boqHeaderId },
        });
    }, [boqHeaderId]);

    const handleCancelEdit = useCallback(() => {
        if (data) {
            setFormData({
                title: data.title || '',
                status: data.status || 'draft',
            });
        }
        setIsEditing(false);
    }, [data]);

    const handleSubmitEdit = useCallback(async (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.title.trim()) {
            showToast('Title is required.', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            await boqHeaderApi.update(boqHeaderId, {
                title: formData.title.trim(),
                status: formData.status,
            });
            showToast('BOQ header updated successfully.', 'success');
            setIsEditing(false);
            await fetchData();
        } catch (err) {
            showToast(err.message || 'Failed to update BOQ header.', 'danger');
        } finally {
            setSubmitting(false);
        }
    }, [boqHeaderId, formData, fetchData]);

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (itemsPermLoading || boqPermLoading) {
        return <LoadingComponent subName="BOQ Management" title="BOQ Items" message="Checking Permissions…" />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="boq-items" requiredAction="view">
            <>
                <PageTitle title={isEditing ? 'Edit BOQ' : 'BOQ Details'} />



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
                            can={canBoqManagement}
                            api={boqHeaderApi}
                            modelName="BOQ Header"
                            isEditing={isEditing}
                            setIsEditing={setIsEditing}
                            onSubmitEdit={handleSubmitEdit}
                            onCancelEdit={handleCancelEdit}
                            fallbackUrl={`/project-management/boq-management?company=${resolvedCompanyId}`}
                            showDelete={canBoqManagement?.delete}
                            showHistory={canBoqManagement?.auditView}
                            onDeleteSuccess={() => router.push(`/project-management/boq-management?company=${resolvedCompanyId}`)}
                            historyFetchData={() => boqHeaderApi.getHistory(boqHeaderId)}
                            submitting={submitting}
                            saveDisabled={!formData.title.trim()}
                            onExportPdf={handleExportBoqPdf}
                        />

                        <Row>
                            <Col xl={12}>
                                <BoqInfoSection
                                    data={data}
                                    isEditing={isEditing}
                                    formData={formData}
                                    onChange={handleFormChange}
                                    statuses={statuses}
                                />

                                <BoqItemsSection
                                    boqHeaderId={boqHeaderId}
                                    boqHeaderCode={data.code}
                                    companyId={resolvedCompanyId}
                                    project={data.project}
                                    projectWork={data.project_work}
                                    uiPermissions={uiPermissions}
                                />
                            </Col>
                        </Row>
                    </>
                )}
            </>
        </PageAccessGuard>
    );
};

export default BoqItemsPage;
