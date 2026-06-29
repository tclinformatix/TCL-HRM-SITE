'use client';

import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import { projectApi } from '../../../project/utils/projectApi';
import { boqBudgetingApi } from '../../utils/budgetApi';
import { showToast } from '@/utils/toast';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

import BudgetInfoSection from './components/BudgetInfoSection';
import BudgetSummarySection from './components/BudgetSummarySection';
import BudgetAnalysisSection from './components/BudgetAnalysisSection';
import BudgetItemsSection from './components/BudgetItemsSection';
import SignatoryCard from '@/components/signatory/SignatoryCard';

const BudgetItemsPage = () => {
    const { budgetHeaderId } = useParams();
    const searchParams = useSearchParams();
    const companyId = searchParams.get('company_id');
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permLoading, can } = useModulePermissions('budget-items', [
        'view', 'create', 'update', 'delete',
        'audit-view', 'audit-view-model',
        'approve', 'reject', 'override',
        'submit', 'resubmit', 'analysis', 'export',
    ]);

    const { loading: budgetMgmtPermLoading, can: canBudgetManagement } = useModulePermissions('budget-management', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    const uiPermissions = useMemo(() => ({
        canCreate: can?.create,
        canUpdate: can?.update,
        canDelete: can?.delete,
        canAuditView: can?.auditView,
        canAuditViewModel: can?.auditViewModel,
        canApprove: can?.approve,
        canReject: can?.reject,
        canOverride: can?.override,
        canSubmit: can?.submit,
        canResubmit: can?.resubmit,
        canAnalysis: can?.analysis,
        canExport: can?.export,
    }), [can]);

    // ── Data ──────────────────────────────────────────────────────────────────
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [resolvedCompanyId, setResolvedCompanyId] = useState(companyId);
    const [boqHeaderLineEstimatedCost, setBoqHeaderLineEstimatedCost] = useState(0);
    const [grandTotal, setGrandTotal] = useState({
        total_cost: 0,
        total_quantity: 0,
        grand_total_before_vat_addition: 0,
        grand_total_after_vat_addition: 0
    });

    const remainingAmount = useMemo(() => {
        return boqHeaderLineEstimatedCost - grandTotal.total_cost;
    }, [boqHeaderLineEstimatedCost, grandTotal.total_cost]);

    // Keep resolvedCompanyId in sync with valid query parameters
    useEffect(() => {
        if (companyId && companyId !== 'null') {
            setResolvedCompanyId(companyId);
        }
    }, [companyId]);

    const [submitting, setSubmitting] = useState(false);
    const [showReviseModal, setShowReviseModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({ title: '', vat: '' });
    const [showAnalysis, setShowAnalysis] = useState(false);

    useEffect(() => {
        if (data) {
            setFormData({
                title: data.title || '',
                vat: data.vat !== undefined && data.vat !== null ? String(data.vat) : '',
            });
        }
    }, [data]);

    // ── Alert ─────────────────────────────────────────────────────────────────
    const showAlert = useCallback((message, type) => {
        showToast(message, type);
    }, []);

    // ── Tab title ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const title = data?.title ?? budgetHeaderId;
        document.title = `Budget Items - ${title} - NEXORA`;
        return () => { document.title = 'NEXORA'; };
    }, [data?.title, budgetHeaderId]);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const headerData = await boqBudgetingApi.getById(budgetHeaderId);
            setData(headerData);
            setBoqHeaderLineEstimatedCost(headerData?.boq_header_line_estimated_cost || 0);

            // Auto-resolve companyId if it is missing or "null"
            let compId = companyId;
            if (!compId || compId === 'null') {
                const projectCode = headerData?.boq_header_project_code;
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
            showAlert(err.message || 'Failed to load budgeting header data.', 'danger');
        } finally {
            setLoading(false);
        }
    }, [budgetHeaderId, companyId, searchParams, router, showAlert]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleWorkflowAction = useCallback(async (action) => {
        if (!budgetHeaderId) return;
        setSubmitting(true);
        try {
            let msg = '';
            if (action === 'submit') {
                await boqBudgetingApi.submitForApproval(budgetHeaderId);
                msg = 'Budget submitted successfully.';
            } else if (action === 'resubmit') {
                await boqBudgetingApi.resubmit(budgetHeaderId);
                msg = 'Budget resubmitted successfully.';
            } else if (action === 'revise') {
                await boqBudgetingApi.resubmitAfterApproved(budgetHeaderId);
                msg = 'Budget revised successfully.';
            }
            showAlert(msg, 'success');
            fetchData();
        } catch (err) {
            showAlert(err.message || `Failed to ${action} budget.`, 'danger');
        } finally {
            setSubmitting(false);
        }
    }, [budgetHeaderId, fetchData, showAlert]);

    const handleFormChange = useCallback((key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    }, []);

    const handleCancelEdit = useCallback(() => {
        if (data) {
            setFormData({
                title: data.title || '',
                vat: data.vat !== undefined && data.vat !== null ? String(data.vat) : '',
            });
        }
        setIsEditing(false);
    }, [data]);

    const handleSubmitEdit = useCallback(async (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.title.trim()) {
            showAlert('Title is required.', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            await boqBudgetingApi.update(budgetHeaderId, {
                title: formData.title.trim(),
                vat: formData.vat !== '' ? Number(formData.vat) : 0,
            });
            showAlert('Budgeting header updated successfully.', 'success');
            setIsEditing(false);
            await fetchData();
        } catch (err) {
            showAlert(err.message || 'Failed to update budgeting header.', 'danger');
        } finally {
            setSubmitting(false);
        }
    }, [budgetHeaderId, formData, fetchData, showAlert]);

    const handleBack = () => {
        const fromParam = searchParams.get('from');
        const boqHeaderIdParam = searchParams.get('boq_header_id');
        if (fromParam === 'boq-items') {
            if (boqHeaderIdParam) {
                router.push(`/project-management/boq-management/boq-items/${boqHeaderIdParam}?company_id=${resolvedCompanyId}`);
            } else {
                router.push(`/project-management/boq-management/boq-items?company=${resolvedCompanyId}`);
            }
        } else {
            router.push(`/project-management/budget-management?company_id=${resolvedCompanyId}`);
        }
    };

    const extraActions = useMemo(() => {
        if (!data) return null;
        return (
            <>
                {data.can_resubmit_after_approved && can?.submit && (
                    <AppButton
                        variant="warning"
                        size="sm"
                        disabled={submitting}
                        onClick={() => setShowReviseModal(true)}
                        icon="solar:pen-new-square-broken"
                    >
                        {submitting ? 'Revising...' : 'Revise'}
                    </AppButton>
                )}
                {data.status_display === 'Rejected' && can?.update && (
                    <AppButton
                        variant="soft-warning"
                        size="sm"
                        disabled={submitting}
                        onClick={() => setIsEditing(true)}
                        icon="solar:pen-2-broken"
                    >
                        Edit Budget
                    </AppButton>
                )}
            </>
        );
    }, [data, can?.submit, can?.update, submitting]);

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permLoading || budgetMgmtPermLoading) {
        return <LoadingComponent subName="Budgeting" title="Budget Items" message="Checking Permissions…" />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="budget-items" requiredAction="view">
            <>
                <PageTitle title="Budget Items" />

                {loading && (
                    <LoadingComponent subName="Budgeting" title="Budget Items" message="Loading…" />
                )}

                {data && !loading && (
                    <>
                        <DetailsPageHeader
                            record={{
                                ...data,
                                name: data?.title,
                                code: data?.boq_header_code,
                            }}
                            can={canBudgetManagement}
                            api={{
                                ...boqBudgetingApi,
                                submitApproval: () => handleWorkflowAction('submit'),
                                resubmit: () => handleWorkflowAction('resubmit'),
                            }}
                            modelName="Budget"
                            onBack={handleBack}
                            enableWorkflow={true}
                            onWorkflowSuccess={fetchData}
                            extraActions={extraActions}
                            showDelete={canBudgetManagement?.delete}
                            showHistory={canBudgetManagement?.auditView}
                            onDeleteSuccess={() => router.push(`/project-management/budget-management?company_id=${resolvedCompanyId}`)}
                            historyFetchData={() => boqBudgetingApi.getHistory(budgetHeaderId)}
                            isEditing={isEditing}
                            setIsEditing={setIsEditing}
                            onSubmitEdit={handleSubmitEdit}
                            onCancelEdit={handleCancelEdit}
                            submitting={submitting}
                            saveDisabled={!formData.title.trim()}
                        />

                        <Row>
                            <Col xl={12}>
                                <BudgetInfoSection
                                    data={data}
                                    isEditing={isEditing}
                                    formData={formData}
                                    onChange={handleFormChange}
                                />

                                <div className="d-flex justify-content-end mb-2">
                                    {uiPermissions.canAnalysis && (
                                        <button
                                            type="button"
                                            className="btn btn-link p-0 d-inline-flex align-items-center gap-1 text-decoration-none fs-13 fw-semibold text-secondary shadow-none border-0"
                                            onClick={() => setShowAnalysis(prev => !prev)}
                                        >
                                            <IconifyIcon icon={showAnalysis ? "solar:eye-closed-broken" : "solar:eye-broken"} className="fs-16" />
                                            {showAnalysis ? 'Hide Analytics' : 'Show Analytics'}
                                        </button>
                                    )}
                                </div>

                                {showAnalysis && uiPermissions.canAnalysis && (
                                    <BudgetAnalysisSection
                                        budgetHeaderId={budgetHeaderId}
                                        estimatedCost={boqHeaderLineEstimatedCost}
                                        grandTotal={grandTotal}
                                        remainingAmount={remainingAmount}
                                        canExport={uiPermissions.canExport}
                                    />
                                )}

                                <BudgetSummarySection
                                    estimatedCost={boqHeaderLineEstimatedCost}
                                    grandTotal={grandTotal}
                                    remainingAmount={remainingAmount}
                                />

                                <BudgetItemsSection
                                    budgetHeaderId={budgetHeaderId}
                                    budgetVersions={data.boq_budget_versions || []}
                                    latestVersionId={data.boq_budget_latest_version_pk}
                                    headerStatus={data.status_display}
                                    companyId={resolvedCompanyId}
                                    uiPermissions={uiPermissions}
                                    showAlert={showAlert}
                                    onRefresh={fetchData}
                                    remainingAmount={remainingAmount}
                                    onGrandTotalChange={setGrandTotal}
                                />

                                {data.signatory_details && Object.keys(data.signatory_details).length > 0 && (
                                    <Row className="mt-3">
                                        <Col xl={12}>
                                            <SignatoryCard
                                                signatory_details={data.signatory_details}
                                                signatory_history={data.signatory_history || {}}
                                                objectId={data.boq_budget_latest_version_pk}
                                                modelName={'boqbudgetversion'}
                                                status={data.status_display}
                                                uiPermissions={uiPermissions}
                                                onActionSuccess={fetchData}
                                            />
                                        </Col>
                                    </Row>
                                )}
                            </Col>
                        </Row>

                        <ActionConfirmModal
                            show={showReviseModal}
                            onHide={() => setShowReviseModal(false)}
                            onConfirm={async () => {
                                await handleWorkflowAction('revise');
                                  setShowReviseModal(false);
                            }}
                            actionName="Revise"
                            variant="warning"
                            icon="solar:pen-new-square-broken"
                            message="Are you sure you want to revise this budget? This will create a new draft version from the approved budget."
                            itemName={data?.title}
                            submitting={submitting}
                        />
                    </>
                )}
            </>
        </PageAccessGuard>
    );
};

export default BudgetItemsPage;
