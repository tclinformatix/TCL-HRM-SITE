'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import PageTitle from '@/components/ui/PageTitle';
import InfoAlert from '@/components/ui/InfoAlert';
import LoadingComponent from '@/components/ui/LoadingComponent';
import StatusBadge from '@/components/ui/StatusBadge';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

import { emergencyAdvancePayoutApi } from '../utils/emergencyAdvancePayoutApi';
import EditEmergencyAdvancePayoutModal from '../modals/EditEmergencyAdvancePayoutModal';

const FEATURE_NAME = 'emergency-advance-payout';
const LIST_PATH = '/salary/emergency-advance-payouts';

const actorName = (info) => info?.employee_full_name || '—';

const EmergencyAdvancePayoutDetailsPage = () => {
    const { id } = useParams();
    const router = useRouter();

    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
    ]);

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState(null);
    const [submittingEdit, setSubmittingEdit] = useState(false);
    const editModal = useModal();

    const fetchRecord = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        setApiError(null);
        try {
            setDetails(await emergencyAdvancePayoutApi.getById(id));
        } catch (err) {
            setApiError(err);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchRecord();
    }, [fetchRecord]);

    const handleEditSubmit = async (data) => {
        setSubmittingEdit(true);
        try {
            await emergencyAdvancePayoutApi.update(id, data);
            showToast('Record updated.', 'success');
            editModal.hide();
            fetchRecord();
        } catch (err) {
            showToast(err.message || 'Failed to update the record.', 'danger');
        } finally {
            setSubmittingEdit(false);
        }
    };

    const employee = details?.employee_details || {};
    const isEarlyPayout = details?.kind === 'EARLY_PAYOUT';
    const syncIssues = details?.sync_issues || [];

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading}
                subName="Salary Advance"
                title="Emergency Advance / Early Payout"
            >
                {loading && !details ? (
                    <LoadingComponent />
                ) : (
                    <>
                        <PageTitle title="Emergency Advance / Early Payout" subName="Salary Advance" />

                        <DetailsPageHeader
                            title={details?.employee_name || 'Emergency Advance / Early Payout'}
                            subTitle={details ? `${details.employee_id} • ${details.kind_display} • ${details.pay_period_name}` : ''}
                            customStatus={details?.status}
                            record={{ ...details, status_display: details?.status_display }}
                            can={{ ...can, update: can.update && details?.can_edit, delete: can.delete && details?.can_delete }}
                            api={emergencyAdvancePayoutApi}
                            modelName="Emergency Advance / Early Payout"
                            isHrm={true}
                            setIsEditing={details?.can_edit && can.update ? editModal.show : undefined}
                            showDelete={Boolean(details?.can_delete)}
                            onBack={() => router.push(LIST_PATH)}
                            onDeleteSuccess={() => router.push(LIST_PATH)}
                        />

                        {syncIssues.length > 0 && (
                            <InfoAlert variant="warning" icon="solar:danger-triangle-broken" alignStart>
                                <div className="fw-semibold">Not in the calculated payroll</div>
                                {syncIssues.map((issue) => (
                                    <div key={issue.id} className="fs-13">
                                        {issue.payroll_run_name} ({issue.payroll_run_status?.toLowerCase()}) was calculated
                                        before this record. It stays flagged until the record is migrated to a salary advance
                                        and that advance is disbursed; then recalculate {details?.employee_name} in that run.
                                    </div>
                                ))}
                            </InfoAlert>
                        )}

                        <Row className="g-3">
                            <Col xl={12}>
                                <DetailsCard title={isEarlyPayout ? 'Early Payout' : 'Emergency Advance'}>
                                    <Row className="g-3">
                                        <DetailsField label="Employee Name" value={employee.employee_full_name || details?.employee_name} />
                                        <DetailsField label="Employee ID" value={details?.employee_id} fontMonospace />
                                        <DetailsField label="Designation" value={employee.designation} />
                                        <DetailsField label="Department" value={employee.department} />

                                        <DetailsField label="Type" value={details?.kind_display} />
                                        <DetailsField label="Pay Period" value={details?.pay_period_name} />
                                        <DetailsField label="Payroll Run" value={details?.payroll_run_name || 'No payroll run yet'} />
                                        <DetailsField label="Payroll Run Status" value={details?.payroll_run_status}>
                                            {details?.payroll_run_status ? <StatusBadge value={details.payroll_run_status} /> : '—'}
                                        </DetailsField>

                                        <DetailsField label="Amount" value={formatCurrency(details?.amount)} fontMonospace />
                                        <DetailsField label="Amount Source" value={details?.amount_source_display} />
                                        <DetailsField
                                            label="Salary Structure Default"
                                            value={details?.default_amount != null ? formatCurrency(details.default_amount) : '—'}
                                            fontMonospace
                                        />
                                        <DetailsField label="Status" value={details?.status}>
                                            <StatusBadge value={details?.status} status_display={details?.status_display} />
                                        </DetailsField>

                                        <DetailsField label="Reason" value={details?.reason} xl={6} lg={6} md={12} />
                                        <DetailsField label="Remarks" value={details?.remarks} xl={6} lg={6} md={12} />
                                    </Row>
                                </DetailsCard>
                            </Col>

                            {isEarlyPayout && (
                                <Col xl={6}>
                                    <DetailsCard title="Disbursement">
                                        <Row className="g-3">
                                            <DetailsField label="Payment Date" value={formatDate(details?.payment_date, '—')} xl={6} lg={6} />
                                            <DetailsField label="Disbursed At" value={formatDate(details?.disbursed_at, '—')} xl={6} lg={6} />
                                            <DetailsField label="Disbursed By" value={actorName(details?.disbursed_by_info)} xl={6} lg={6} />
                                        </Row>
                                    </DetailsCard>
                                </Col>
                            )}

                            {!isEarlyPayout && (
                                <Col xl={6}>
                                    <DetailsCard title="Migration">
                                        {details?.migrated_advance ? (
                                            <Row className="g-3">
                                                <DetailsField label="Salary Advance" xl={6} lg={6}>
                                                    <Link href={`/salary/salary-advance-management/${details.migrated_advance.id}`}>
                                                        Advance #{details.migrated_advance.id}
                                                    </Link>
                                                </DetailsField>
                                                <DetailsField label="Advance Status" xl={6} lg={6}>
                                                    <StatusBadge
                                                        value={details.migrated_advance.status}
                                                        status_display={details.migrated_advance.status_display}
                                                    />
                                                </DetailsField>
                                                <DetailsField label="Advance Amount" value={formatCurrency(details.migrated_advance.advance_amount)} xl={6} lg={6} />
                                                <DetailsField label="Recovery From" value={details.migrated_advance.recovery_period_name} xl={6} lg={6} />
                                                <DetailsField label="Migrated At" value={formatDate(details?.migrated_at, '—')} xl={6} lg={6} />
                                                <DetailsField label="Migrated By" value={actorName(details?.migrated_by_info)} xl={6} lg={6} />
                                            </Row>
                                        ) : (
                                            <div className="text-muted fs-13">
                                                Not migrated yet. Open Salary Advance Management, choose Create, and import
                                                this record to raise it as a salary advance.
                                            </div>
                                        )}
                                    </DetailsCard>
                                </Col>
                            )}

                            <Col xl={6}>
                                <DetailsCard title="Record">
                                    <Row className="g-3">
                                        <DetailsField label="Created By" value={actorName(details?.created_by_info)} xl={6} lg={6} />
                                        <DetailsField label="Created At" value={formatDate(details?.created_at, '—')} xl={6} lg={6} />
                                        <DetailsField label="Updated By" value={actorName(details?.updated_by_info)} xl={6} lg={6} />
                                        <DetailsField label="Updated At" value={formatDate(details?.updated_at, '—')} xl={6} lg={6} />
                                    </Row>
                                </DetailsCard>
                            </Col>
                        </Row>

                        <EditEmergencyAdvancePayoutModal
                            show={editModal.open}
                            onHide={editModal.hide}
                            onSubmit={handleEditSubmit}
                            record={details}
                            submitting={submittingEdit}
                        />
                    </>
                )}
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmergencyAdvancePayoutDetailsPage;
