'use client';

import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import IconifyIcon         from '@/components/wrappers/IconifyIcon';
import PageTitle           from '@/components/PageTitle';
import PageAccessGuard     from '@/components/PageAccessGuard';
import LoadingComponent    from '@/components/LoadingComponent';
import { usePagePermissions } from '@/hooks/usePermissions';
import { boqBudgetingApi }    from '@/utils/projectManagementApi';

import BudgetInfoSection       from './components/BudgetInfoSection';
import BudgetItemsSection      from './components/BudgetItemsSection';
import SignatoryCard from '@/components/signatory/SignatoryCard';

const BudgetItemsPage = () => {
    const { budgetHeaderId } = useParams();
    const searchParams       = useSearchParams();
    const companyId          = searchParams.get('company_id');
    const router             = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permLoading, hasPermission, isSuperUser } =
        usePagePermissions('budget-items', [
            'view', 'create', 'update', 'delete',
            'audit-view', 'audit-view-model',
            'approve', 'reject', 'override',
            'submit', 'resubmit',
        ]);

    const uiPermissions = useMemo(() => ({
        canCreate:         hasPermission('create'),
        canUpdate:         hasPermission('update'),
        canDelete:         hasPermission('delete'),
        canAuditView:      hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canApprove:        hasPermission('approve'),
        canReject:         hasPermission('reject'),
        canOverride:       hasPermission('override'),
        canSubmit:         hasPermission('submit'),
        canResubmit:       hasPermission('resubmit'),
    }), [hasPermission, isSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Data ──────────────────────────────────────────────────────────────────
    const [data,    setData]    = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error,   setError]   = useState('');

    // ── Alert ─────────────────────────────────────────────────────────────────
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const showAlert = useCallback((message, type) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert(a => ({ ...a, show: false })), 5000);
    }, []);

    // ── Tab title ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const title = data?.title ?? budgetHeaderId;
        document.title = `Budget Items - ${title} - NEXORA`;
        return () => { document.title = 'NEXORA'; };
    }, [data?.title, budgetHeaderId]);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchData = useCallback(async () => {
        if (!budgetHeaderId) return;
        setLoading(true); setError('');
        try {
            const headerData = await boqBudgetingApi.getById(budgetHeaderId);
            setData(headerData);
        } catch (err) {
            setError(err.message || 'Failed to load budgeting header data.');
        } finally {
            setLoading(false);
        }
    }, [budgetHeaderId]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleWorkflowAction = useCallback(async (action) => {
        if (!budgetHeaderId) return;
        setSubmitting(true);
        try {
            if (action === 'submit') {
                await boqBudgetingApi.submitForApproval(budgetHeaderId);
            } else if (action === 'resubmit') {
                await boqBudgetingApi.resubmit(budgetHeaderId);
            }
            showAlert(`Budget ${action}ted successfully.`, 'success');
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
                <PageTitle subName="Budgeting" title="Budget Items" />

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
                    <LoadingComponent subName="Budgeting" title="Budget Items" message="Loading…" />
                )}

                {data && !loading && (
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
                                onWorkflowAction={handleWorkflowAction}
                                workflowLoading={submitting}
                            />

                            <BudgetItemsSection
                                budgetHeaderId={budgetHeaderId}
                                budgetVersions={data.boq_budget_versions || []}
                                latestVersionId={data.boq_budget_latest_version_pk}
                                headerStatus={data.status_display}
                                companyId={companyId}
                                uiPermissions={uiPermissions}
                                showAlert={showAlert}
                                onRefresh={fetchData}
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
                )}
            </>
        </PageAccessGuard>
    );
};

export default BudgetItemsPage;
