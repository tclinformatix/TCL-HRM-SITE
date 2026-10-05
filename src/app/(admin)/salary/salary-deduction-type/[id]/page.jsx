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

import { salaryDeductionApi } from '../utils/salaryDeductionApi';
import EditSalaryDeductionModal from '../modals/EditSalaryDeductionModal';

const FEATURE_NAME = 'salary-deduction-type';

const getCategoryBadgeClass = (category) => {
    switch (category) {
        case 'STATUTORY':
            return 'bg-primary-subtle text-primary border border-primary-subtle';
        case 'TAX':
            return 'bg-warning-subtle text-warning border border-warning-subtle';
        case 'INSURANCE':
            return 'bg-info-subtle text-info border border-info-subtle';
        case 'LOAN':
            return 'bg-danger-subtle text-danger border border-danger-subtle';
        case 'ADVANCE':
            return 'bg-secondary-subtle text-dark border';
        case 'VOLUNTARY':
            return 'bg-success-subtle text-success border border-success-subtle';
        default:
            return 'bg-light text-muted border';
    }
};

export default function SalaryDeductionDetailsPage() {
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
            const data = await salaryDeductionApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load salary deduction details.', 'danger');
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
            await salaryDeductionApi.update(recordId, payload);
            showToast('Salary deduction updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update salary deduction.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Salary"
                title="Salary Deduction Details"
                message="Loading salary deduction details..."
            />
        );
    }

    const isPercentage = details?.calculation_type === 'PERCENTAGE';
    const numAmount = Number(details?.default_amount);
    const formattedAmount = isPercentage
        ? `${details?.default_amount}%`
        : !isNaN(numAmount)
        ? `৳${numAmount.toLocaleString('en-BD', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
          })}`
        : details?.default_amount || '—';

    const maxLimitNum = Number(details?.max_deduction_amount);
    const formattedMaxLimit =
        details?.max_deduction_amount !== null &&
        details?.max_deduction_amount !== undefined &&
        details?.max_deduction_amount !== ''
            ? !isNaN(maxLimitNum)
                ? `৳${maxLimitNum.toLocaleString('en-BD', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                  })}`
                : details.max_deduction_amount
            : '—';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Salary Deduction Details" />

            {/* Standard Details Page Header with Smart Navigation, Actions Dropdown (Edit, Delete, Audit History) */}
            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.deduction_name,
                }}
                title={details?.deduction_name || 'Salary Deduction Type'}
                subTitle={`Code: ${details?.deduction_code || '—'} • Company: ${
                    details?.company_details?.name || '—'
                }`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={salaryDeductionApi}
                modelName="Salary Deduction Type"
                setIsEditing={editModal.show}
                fallbackUrl="/salary/salary-deduction-type"
                onDeleteSuccess={() => {
                    router.push('/salary/salary-deduction-type');
                }}
                historyFetchData={() => salaryDeductionApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Specifications Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Deduction Specifications"
                        titleIcon="solar:wallet-money-broken"
                    >
                        <DetailsField
                            label="Deduction Name"
                            value={details?.deduction_name}
                        />

                        <DetailsField label="Deduction Code">
                            {details?.deduction_code ? (
                                <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
                                    {details.deduction_code}
                                </span>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField label="Category">
                            <span
                                className={`badge ${getCategoryBadgeClass(
                                    details?.category
                                )} px-2 py-1 fs-12 fw-medium`}
                            >
                                {details?.category_display || details?.category || '—'}
                            </span>
                        </DetailsField>

                        <DetailsField label="Calculation Type">
                            <span
                                className={`badge ${
                                    isPercentage
                                        ? 'bg-primary-subtle text-primary border border-primary-subtle'
                                        : 'bg-info-subtle text-info border border-info-subtle'
                                } px-2 py-1 fs-12 fw-medium`}
                            >
                                <IconifyIcon
                                    icon={
                                        isPercentage
                                            ? 'solar:pie-chart-2-broken'
                                            : 'solar:banknote-2-broken'
                                    }
                                    className="me-1 fs-13 align-middle"
                                />
                                {details?.calculation_type_display ||
                                    (isPercentage
                                        ? 'Percentage of Gross Salary'
                                        : 'Fixed Amount')}
                            </span>
                        </DetailsField>

                        <DetailsField label="Default Amount">
                            <span className="badge bg-light text-primary border font-monospace fs-13 px-2 py-1 fw-bold">
                                {formattedAmount}
                            </span>
                        </DetailsField>

                        <DetailsField label="Max Deduction Cap">
                            <span className="text-body-emphasis fs-13 font-monospace fw-semibold">
                                {formattedMaxLimit}
                            </span>
                        </DetailsField>

                        <DetailsField
                            label="Company"
                            value={
                                details?.company_details?.name
                                    ? `${details.company_details.name} (${
                                          details.company_details.short_name || 'TCL'
                                      })`
                                    : '—'
                            }
                        />

                        <DetailsField label="Mandatory Status">
                            <span
                                className={`badge ${
                                    details?.is_mandatory
                                        ? 'bg-danger-subtle text-danger border border-danger-subtle'
                                        : 'bg-light text-muted border'
                                } px-2 py-1 fs-12 fw-medium`}
                            >
                                <IconifyIcon
                                    icon={
                                        details?.is_mandatory
                                            ? 'solar:shield-warning-bold-duotone'
                                            : 'solar:notes-minimalistic-broken'
                                    }
                                    className="me-1 fs-13 align-middle"
                                />
                                {details?.is_mandatory
                                    ? 'Mandatory for All'
                                    : 'Optional / Discretionary'}
                            </span>
                        </DetailsField>

                        <DetailsField label="Status">
                            <StatusBadge value={details?.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 2. Policy & Description Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Description & Guidelines"
                        titleIcon="solar:document-text-broken"
                    >
                        <Col xs={12}>
                            <span className="text-dark fs-12 mb-1 d-block select-none fw-semibold">
                                Description
                            </span>
                            {details?.description ? (
                                <p className="text-body-emphasis fs-13 mb-0 lh-base p-3 bg-light rounded border">
                                    {details.description}
                                </p>
                            ) : (
                                <span className="text-muted fs-13 fst-italic">
                                    No description provided for this salary deduction.
                                </span>
                            )}
                        </Col>
                    </DetailsCard>
                </Col>
            </Row>

            {/* Standard Edit Modal overlay triggered via DetailsPageHeader */}
            <EditSalaryDeductionModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
