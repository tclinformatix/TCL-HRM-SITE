'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Row, Col, Card, CardBody, Badge } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { bonusTypesApi } from '../utils/bonusTypesApi';
import EditBonusTypeModal from '../modals/EditBonusTypeModal';

const FEATURE_NAME = 'bonus-types';

const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    try {
        const d = new Date(dateStr);
        return d.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return String(dateStr);
    }
};

export default function BonusTypeDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const recordId = params?.id;

    // RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [calcTypeOptions, setCalcTypeOptions] = useState([]);

    const editModal = useModal();

    // Fetch Details & Utils
    const fetchDetails = useCallback(async () => {
        if (!recordId) return;
        setLoading(true);
        try {
            const [data, utils] = await Promise.all([
                bonusTypesApi.getById(recordId),
                bonusTypesApi.getUtils({ static: 'true' }).catch(() => null),
            ]);
            setDetails(data);

            if (utils?.calculation_types) {
                if (Array.isArray(utils.calculation_types)) {
                    setCalcTypeOptions(utils.calculation_types);
                } else if (typeof utils.calculation_types === 'object') {
                    setCalcTypeOptions(
                        Object.entries(utils.calculation_types).map(([k, v]) => ({
                            value: k,
                            label: v,
                        }))
                    );
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to load bonus type details.', 'danger');
        } finally {
            setLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        if (!permissionsLoading && can.view) {
            fetchDetails();
        }
    }, [permissionsLoading, can.view, fetchDetails]);

    // Handle Edit Submission
    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            const updated = await bonusTypesApi.update(id, payload);
            showToast('Bonus type updated successfully.', 'success');
            editModal.hide();
            // Refresh details or update local state
            setDetails((prev) => ({ ...prev, ...updated }));
            fetchDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update bonus type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Handle Delete Navigation
    const handleDeleteSuccess = () => {
        showToast('Bonus type deleted successfully.', 'success');
        router.push('/salary/bonus-types');
    };

    if (permissionsLoading || (loading && !details)) {
        return (
            <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
                <LoadingComponent />
            </PageAccessGuard>
        );
    }

    if (!details) {
        return (
            <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
                <div className="text-center py-5">
                    <h5 className="text-muted">Bonus Type record not found.</h5>
                </div>
            </PageAccessGuard>
        );
    }

    const isFixed = details.calculation_type === 'FIXED';
    const isPercentage = details.calculation_type === 'PERCENTAGE';
    const isPerformance = details.calculation_type === 'PERFORMANCE';

    const calculationDisplay =
        details.calculation_type_display ||
        (isFixed ? 'Fixed Amount' : isPercentage ? 'Percentage of Salary' : isPerformance ? 'Performance Based' : details.calculation_type);

    const benefitValueDisplay = isFixed
        ? details.amount_display ? `৳${details.amount_display}` : formatCurrency(details.default_amount)
        : isPercentage
        ? `${details.percentage}% of Base Salary`
        : details.default_amount
        ? details.amount_display ? `৳${details.amount_display}` : formatCurrency(details.default_amount)
        : details.percentage
        ? `${details.percentage}%`
        : 'Performance Based (Variable)';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title={`Bonus Type: ${details.bonus_name}`} />

            {/* Standard Details Page Header */}
            <DetailsPageHeader
                record={details}
                displayTitle={details.bonus_name}
                resolvedSubTitle={details.bonus_code || `Bonus Type #${details.id}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                customStatus={details.is_active ? 'ACTIVE' : 'INACTIVE'}
                api={bonusTypesApi}
                modelName="Bonus Type"
                fallbackUrl="/salary/bonus-types"
                setIsEditing={editModal.show}
                onDeleteSuccess={handleDeleteSuccess}
                historyFetchData={() => bonusTypesApi.getHistory(recordId)}
            />

            {/* Top KPI Metric Cards */}
            <Row className="g-3 mb-3">
                <Col xs={12} sm={6} lg={3}>
                    <Card className="border shadow-none h-100">
                        <CardBody className="p-3">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                                        Calculation Mode
                                    </span>
                                    <h5 className="mb-0 text-dark fw-bold">{calculationDisplay}</h5>
                                </div>
                                <div className="avatar-sm rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:calculator-minimalistic-broken" className="fs-20" />
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xs={12} sm={6} lg={3}>
                    <Card className="border shadow-none h-100">
                        <CardBody className="p-3">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                                        Amount / Rate
                                    </span>
                                    <h5 className="mb-0 text-dark fw-bold font-monospace">
                                        {benefitValueDisplay}
                                    </h5>
                                </div>
                                <div className="avatar-sm rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:wallet-money-broken" className="fs-20" />
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xs={12} sm={6} lg={3}>
                    <Card className="border shadow-none h-100">
                        <CardBody className="p-3">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                                        Tax Treatment
                                    </span>
                                    <h5 className="mb-0 text-dark fw-bold">
                                        {details.is_taxable ? (
                                            <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-12">
                                                Taxable
                                            </span>
                                        ) : (
                                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle fs-12">
                                                Non-Taxable
                                            </span>
                                        )}
                                    </h5>
                                </div>
                                <div className="avatar-sm rounded-circle bg-warning-subtle text-warning d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:shield-warning-broken" className="fs-20" />
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>

                <Col xs={12} sm={6} lg={3}>
                    <Card className="border shadow-none h-100">
                        <CardBody className="p-3">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                                        Recurrence
                                    </span>
                                    <h5 className="mb-0 text-dark fw-bold">
                                        {details.is_recurring ? (
                                            <span className="badge bg-info-subtle text-info border border-info-subtle fs-12">
                                                Recurring Cycle
                                            </span>
                                        ) : (
                                            <span className="badge bg-light text-muted border fs-12">
                                                One-Time
                                            </span>
                                        )}
                                    </h5>
                                </div>
                                <div className="avatar-sm rounded-circle bg-info-subtle text-info d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:restart-broken" className="fs-20" />
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Specifications Details Section */}
            <Row className="g-3">
                <Col xl={12}>
                    <DetailsCard title="Bonus Type Specifications" className="mb-3">
                        <DetailsField
                            label="Company"
                            value={details.company_details?.name || '—'}
                            xl={4}
                            lg={4}
                            md={6}
                        >
                            <div className="d-flex align-items-center gap-2">
                                <span className="fw-semibold text-dark fs-13">
                                    {details.company_details?.name || '—'}
                                </span>
                                {details.company_details?.short_name && (
                                    <Badge bg="light" text="dark" className="border font-monospace fs-11">
                                        {details.company_details.short_name}
                                    </Badge>
                                )}
                            </div>
                        </DetailsField>

                        <DetailsField
                            label="Bonus Name"
                            value={details.bonus_name}
                            xl={4}
                            lg={4}
                            md={6}
                        />

                        <DetailsField
                            label="Bonus Code"
                            value={details.bonus_code || '—'}
                            fontMonospace
                            xl={4}
                            lg={4}
                            md={6}
                        />

                        <DetailsField
                            label="Calculation Type"
                            value={calculationDisplay}
                            xl={4}
                            lg={4}
                            md={6}
                        />

                        {isFixed && (
                            <DetailsField
                                label="Default Amount"
                                value={details.amount_display ? `৳${details.amount_display}` : formatCurrency(details.default_amount)}
                                fontMonospace
                                xl={4}
                                lg={4}
                                md={6}
                            />
                        )}

                        {isPercentage && (
                            <DetailsField
                                label="Percentage Rate"
                                value={details.percentage ? `${details.percentage}%` : '—'}
                                fontMonospace
                                xl={4}
                                lg={4}
                                md={6}
                            />
                        )}

                        {isPerformance && (
                            <>
                                <DetailsField
                                    label="Baseline Amount"
                                    value={details.default_amount ? (details.amount_display ? `৳${details.amount_display}` : formatCurrency(details.default_amount)) : '—'}
                                    fontMonospace
                                    xl={4}
                                    lg={4}
                                    md={6}
                                />
                                <DetailsField
                                    label="Baseline Percentage"
                                    value={details.percentage ? `${details.percentage}%` : '—'}
                                    fontMonospace
                                    xl={4}
                                    lg={4}
                                    md={6}
                                />
                            </>
                        )}

                        <DetailsField
                            label="Tax Treatment"
                            value={details.is_taxable ? 'Taxable (Subject to payroll withholding)' : 'Non-Taxable (Tax-exempt)'}
                            xl={4}
                            lg={4}
                            md={6}
                        />

                        <DetailsField
                            label="Disbursement Recurrence"
                            value={details.is_recurring ? 'Recurring (Repeats every payroll cycle)' : 'One-Time (Granted as ad-hoc/festival benefit)'}
                            xl={4}
                            lg={4}
                            md={6}
                        />

                        <DetailsField
                            label="Status"
                            xl={4}
                            lg={4}
                            md={6}
                        >
                            <StatusBadge status={details.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        </DetailsField>

                        <DetailsField
                            label="Description / Policy Notes"
                            value={details.description || 'No description provided.'}
                            xl={12}
                            lg={12}
                            md={12}
                        />
                    </DetailsCard>
                </Col>

                {/* Audit & System Traceability Card */}
                <Col xl={12}>
                    <DetailsCard title="System & Audit Information" className="mb-3">
                        <DetailsField
                            label="System Record ID"
                            value={`#${details.id}`}
                            fontMonospace
                            xl={4}
                            lg={4}
                            md={4}
                        />

                        <DetailsField
                            label="Created At"
                            value={formatDateTime(details.created_at)}
                            xl={4}
                            lg={4}
                            md={4}
                        />

                        <DetailsField
                            label="Last Updated At"
                            value={formatDateTime(details.updated_at)}
                            xl={4}
                            lg={4}
                            md={4}
                        />
                    </DetailsCard>
                </Col>
            </Row>

            {/* Modal for Editing Bonus Type */}
            <EditBonusTypeModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                bonusType={details}
                calculationTypes={calcTypeOptions}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
