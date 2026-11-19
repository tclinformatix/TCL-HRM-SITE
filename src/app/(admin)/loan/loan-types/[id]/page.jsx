'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';

import { loanTypeApi } from '../utils/loanTypeApi';
import { formatMaxLimit } from '../utils/loanTypeConstants';
import EditLoanTypeModal from '../modals/EditLoanTypeModal';

const FEATURE_NAME = 'loan-types';

export default function LoanTypeDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await loanTypeApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load loan type details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleUpdate = async (payload) => {
        if (!recordId) return;
        setSubmitting(true);
        try {
            await loanTypeApi.update(recordId, payload);
            showToast('Loan type updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update loan type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Loan"
                title="Loan Type Details"
                message="Loading loan type details..."
            />
        );
    }

    const isPercentage = details?.max_loan_calculation_type === 'PERCENTAGE';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Loan Type Details" />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.loan_name,
                }}
                title={details?.loan_name || 'Loan Type'}
                subTitle={`Code: ${details?.loan_code || '—'} • Company: ${details?.company_details?.name || '—'}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={loanTypeApi}
                modelName="Loan Type"
                setIsEditing={editModal.show}
                fallbackUrl="/loan/loan-types"
                onDeleteSuccess={() => {
                    router.push('/loan/loan-types');
                }}
                historyFetchData={() => loanTypeApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Specifications Card */}
                <Col xl={12}>
                    <DetailsCard title="Loan Specifications" titleIcon="solar:hand-money-broken">
                        <DetailsField label="Loan Name" value={details?.loan_name} />

                        <DetailsField label="Loan Code">
                            {details?.loan_code ? (
                                <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
                                    {details.loan_code}
                                </span>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField label="Maximum Limit Type">
                            <span
                                className={`badge ${isPercentage
                                    ? 'bg-primary-subtle text-primary border border-primary-subtle'
                                    : 'bg-info-subtle text-info border border-info-subtle'
                                    } px-2 py-1 fs-12 fw-medium`}
                            >
                                <IconifyIcon
                                    icon={isPercentage ? 'solar:pie-chart-2-broken' : 'solar:banknote-2-broken'}
                                    className="me-1 fs-13 align-middle"
                                />
                                {details?.max_loan_calculation_type_display ||
                                    (isPercentage ? 'Percentage of Salary' : 'Fixed Amount')}
                            </span>
                        </DetailsField>

                        <DetailsField label="Maximum Loan">
                            <span className="badge bg-light text-primary border font-monospace fs-13 px-2 py-1 fw-bold">
                                {formatMaxLimit(details)}
                            </span>
                        </DetailsField>

                        <DetailsField
                            label="Company"
                            value={
                                details?.company_details?.name
                                    ? `${details.company_details.name} (${details.company_details.short_name || '—'})`
                                    : '—'
                            }
                        />

                        <DetailsField label="Status">
                            <StatusBadge value={details?.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 2. Repayment & Interest Card */}
                <Col xl={12}>
                    <DetailsCard title="Repayment & Interest" titleIcon="solar:calendar-broken">
                        <DetailsField
                            label="Interest Rate"
                            value={details?.interest_rate != null ? `${Number(details.interest_rate)}% per year` : '—'}
                        />
                        <DetailsField
                            label="Interest Method"
                            value={details?.interest_method_display || details?.interest_method}
                        />
                        <DetailsField
                            label="Max Repayment Period"
                            value={details?.max_repayment_period_months ? `${details.max_repayment_period_months} months` : '—'}
                        />
                        <DetailsField
                            label="Repayment Type"
                            value={details?.repayment_type_display || details?.repayment_type}
                        />
                        <DetailsField label="Multiple Loans">
                            <span
                                className={`badge ${details?.allow_multiple
                                    ? 'bg-primary-subtle text-primary border border-primary-subtle'
                                    : 'bg-light text-muted border'
                                    } px-2 py-1 fs-12 fw-medium`}
                            >
                                {details?.allow_multiple ? 'Multiple Allowed' : 'One at a Time'}
                            </span>
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 3. Description Card */}
                <Col xl={12}>
                    <DetailsCard title="Description" titleIcon="solar:document-text-broken">
                        <Col xs={12}>
                            {details?.description ? (
                                <p className="text-body-emphasis fs-13 mb-0 lh-base p-3 bg-light rounded border">
                                    {details.description}
                                </p>
                            ) : (
                                <span className="text-muted fs-13 fst-italic">
                                    No description provided for this loan type.
                                </span>
                            )}
                        </Col>
                    </DetailsCard>
                </Col>
            </Row>

            <EditLoanTypeModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
