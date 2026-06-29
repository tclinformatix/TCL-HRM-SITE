'use client';

import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { usePagePermissions } from '@/hooks/usePermissions';
import { projectApi } from '../../../project/utils/projectApi';
import { boqBudgetingApi } from '../../utils/budgetApi';
import { showToast } from '@/utils/toast';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';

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
    const { loading: permLoading, hasPermission, isSuperUser } =
        usePagePermissions('budget-items', [
            'view', 'create', 'update', 'delete',
            'audit-view', 'audit-view-model',
            'approve', 'reject', 'override',
            'submit', 'resubmit', 'analysis', 'export',
        ]);

    const uiPermissions = useMemo(() => ({
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAuditView: hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canOverride: hasPermission('override'),
        canSubmit: hasPermission('submit'),
        canResubmit: hasPermission('resubmit'),
        canAnalysis: hasPermission('analysis'),
        canExport: hasPermission('export'),
    }), [hasPermission, isSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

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
    const [showSubmitModal, setShowSubmitModal] = useState(false);
    const [showResubmitModal, setShowResubmitModal] = useState(false);
    const [showAnalysis, setShowAnalysis] = useState(false);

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

    useEffect(() => { fetchData(); }, [fetchData]);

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


    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permLoading) {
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
                        {/* ── Page Header ────────────────────────────────────────── */}
                        <section className="d-flex align-items-center justify-content-between mb-3 px-1">
                            <div className="d-flex align-items-center gap-3">
                                <AppButton variant="outline-secondary" size="sm" onClick={() => {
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
                                }}>
                                    <IconifyIcon icon="solar:arrow-left-broken" className="" /> Back
                                </AppButton>
                                <h5 className="mb-0 fw-bold">Budget: {data.title}</h5>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                {(data.can_submit || data.can_resubmit || data.can_resubmit_after_approved) && (
                                    <div className="d-flex align-items-center gap-2">
                                        {data.can_resubmit_after_approved && uiPermissions.canSubmit && (
                                            <AppButton variant="warning" size="sm" disabled={submitting} onClick={() => setShowReviseModal(true)}>
                                                <IconifyIcon icon="solar:pen-new-square-broken" className="" />
                                                {submitting ? 'Revising...' : 'Revise'}
                                            </AppButton>
                                        )}
                                        {data.can_submit && uiPermissions.canSubmit && (
                                            <AppButton variant="success" size="sm" disabled={submitting} onClick={() => setShowSubmitModal(true)}>
                                                <IconifyIcon icon="solar:check-circle-broken" className="" />
                                                {submitting ? 'Submitting...' : 'Submit'}
                                            </AppButton>
                                        )}
                                        {data.can_resubmit && uiPermissions.canResubmit && (
                                            <AppButton variant="primary" size="sm" disabled={submitting} onClick={() => setShowResubmitModal(true)}>
                                                <IconifyIcon icon="solar:restart-broken" className="" />
                                                {submitting ? 'Resubmitting...' : 'Resubmit'}
                                            </AppButton>
                                        )}
                                    </div>
                                )}
                            </div>
                        </section>

                        <Row>
                            <Col xl={12}>
                                <BudgetInfoSection
                                    data={data}
                                    uiPermissions={uiPermissions}
                                    router={router}
                                    onRefresh={() => {
                                        fetchData();
                                        showAlert('Budgeting header updated successfully.', 'success');
                                    }}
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
                                                // taskId={data.id}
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

                        <ActionConfirmModal
                            show={showSubmitModal}
                            onHide={() => setShowSubmitModal(false)}
                            onConfirm={async () => {
                                await handleWorkflowAction('submit');
                                setShowSubmitModal(false);
                            }}
                            actionName="Submit"
                            variant="success"
                            icon="solar:check-circle-broken"
                            message="Are you sure you want to submit this budget for approval?"
                            itemName={data?.title}
                            submitting={submitting}
                        />

                        <ActionConfirmModal
                            show={showResubmitModal}
                            onHide={() => setShowResubmitModal(false)}
                            onConfirm={async () => {
                                await handleWorkflowAction('resubmit');
                                setShowResubmitModal(false);
                            }}
                            actionName="Resubmit"
                            variant="primary"
                            icon="solar:restart-broken"
                            message="Are you sure you want to resubmit this budget for approval?"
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
