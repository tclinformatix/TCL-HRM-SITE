'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Col, Row } from 'react-bootstrap';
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

import { salaryAllowanceApi } from '../utils/salaryAllowanceApi';
import EditSalaryAllowanceModal from '../modals/EditSalaryAllowanceModal';

const FEATURE_NAME = 'salary-allowance-type';

export default function SalaryAllowanceDetailsPage() {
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
            const data = await salaryAllowanceApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load salary allowance details.', 'danger');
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
            await salaryAllowanceApi.update(recordId, payload);
            showToast('Salary allowance updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update salary allowance.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Salary"
                title="Salary Allowance Type Details"
                message="Loading salary allowance type details..."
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

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Salary Allowance Type Details" />

            {/* Standard Details Page Header with Smart Navigation, Actions Dropdown (Edit, Delete, Audit History) */}
            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.allowance_name,
                }}
                title={details?.allowance_name || 'Salary Allowance Type'}
                subTitle={`Code: ${details?.allowance_code || '—'} • Company: ${
                    details?.company_details?.name || '—'
                }`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={salaryAllowanceApi}
                modelName="Salary Allowance Type"
                setIsEditing={editModal.show}
                fallbackUrl="/salary/salary-allowance-type"
                onDeleteSuccess={() => {
                    router.push('/salary/salary-allowance-type');
                }}
                historyFetchData={() => salaryAllowanceApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Specifications Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Allowance Specifications"
                        titleIcon="solar:wallet-money-broken"
                    >
                        <DetailsField
                            label="Allowance Name"
                            value={details?.allowance_name}
                        />

                        <DetailsField label="Allowance Code">
                            {details?.allowance_code ? (
                                <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
                                    {details.allowance_code}
                                </span>
                            ) : (
                                '—'
                            )}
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
                                        ? 'Percentage of Base Salary'
                                        : 'Fixed Amount')}
                            </span>
                        </DetailsField>

                        <DetailsField label="Default Amount">
                            <span className="badge bg-light text-primary border font-monospace fs-13 px-2 py-1 fw-bold">
                                {formattedAmount}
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

                        <DetailsField label="Taxable Allowance">
                            <span
                                className={`badge ${
                                    details?.is_taxable
                                        ? 'bg-warning-subtle text-warning border border-warning-subtle'
                                        : 'bg-secondary-subtle text-secondary border border-secondary-subtle'
                                } px-2 py-1 fs-12 fw-medium`}
                            >
                                <IconifyIcon
                                    icon={
                                        details?.is_taxable
                                            ? 'solar:check-circle-bold-duotone'
                                            : 'solar:close-circle-bold-duotone'
                                    }
                                    className="me-1 fs-13 align-middle"
                                />
                                {details?.is_taxable ? 'Subject to Tax' : 'Non-Taxable'}
                            </span>
                        </DetailsField>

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
                                {details?.is_mandatory ? 'Mandatory for All' : 'Optional / Discretionary'}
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
                                    No description provided for this salary allowance.
                                </span>
                            )}
                        </Col>
                    </DetailsCard>
                </Col>

            </Row>

            {/* Standard Edit Modal overlay triggered via DetailsPageHeader */}
            <EditSalaryAllowanceModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
