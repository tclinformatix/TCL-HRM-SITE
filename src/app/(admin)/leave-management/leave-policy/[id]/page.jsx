'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Row, Col, Badge, Card } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import EditLeavePolicyModal from '../modals/EditLeavePolicyModal';

const LeavePolicyDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const recordId = params?.id;

    // RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions('leave-policy', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
    ]);

    const editModal = useModal();
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await leavePolicyApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load leave policy details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleBack = () => {
        const companyId = details?.company || searchParams.get('company_id') || searchParams.get('company') || '';
        const companyQuery = companyId ? `?company_id=${companyId}` : '';
        router.push(`/leave-management/leave-policy${companyQuery}`);
    };

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await leavePolicyApi.update(id, payload);
            showToast('Leave policy updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update leave policy.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) {
                // Ignore parse errors
            }
        } finally {
            setSubmitting(false);
        }
    };

    const renderBooleanBadge = (value, trueText = 'Yes', falseText = 'No', trueVariant = 'success', falseVariant = 'secondary') => {
        if (value) {
            return (
                <span className={`badge-soft-${trueVariant} border border-${trueVariant} border-opacity-25 px-2 py-0.5 rounded fs-12 fw-medium d-inline-flex align-items-center gap-1`}>
                    <IconifyIcon icon="solar:check-circle-bold" className="fs-14" />
                    {trueText}
                </span>
            );
        }
        return (
            <span className={`badge-soft-${falseVariant} border border-${falseVariant} border-opacity-25 px-2 py-0.5 rounded fs-12 fw-medium d-inline-flex align-items-center gap-1`}>
                <IconifyIcon icon="solar:close-circle-bold" className="fs-14 opacity-75" />
                {falseText}
            </span>
        );
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Leave Management"
                title="Leave Policy Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading Policy Details...'}
            />
        );
    }

    return (
        <PageAccessGuard featureName="leave-policy" requiredAction="view">
            <PageTitle title={details?.leave_type || 'Leave Policy Details'} />

            {details && (
                <>
                    <DetailsPageHeader
                        record={details}
                        can={can}
                        api={leavePolicyApi}
                        modelName="Leave Policy"
                        title={details.leave_type || 'Leave Policy Details'}
                        subTitle={details.company_name}
                        customStatus={details.is_active ? 'Active' : 'Inactive'}
                        setIsEditing={editModal.show}
                        onBack={handleBack}
                        onDeleteSuccess={handleBack}
                        deleteItemName={details.leave_type}
                    />

                    <Row className="g-3">
                        {/* 1. General Policy Configuration */}
                        <Col xl={12}>
                            <DetailsCard
                                title="General Policy Configuration"
                                titleTrailing={
                                    <div className="d-flex align-items-center gap-2">
                                        {details.is_paid ? (
                                            <Badge bg="success-subtle" className="text-success border border-success-subtle fs-12 px-2 py-1">
                                                Paid Leave
                                            </Badge>
                                        ) : (
                                            <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle fs-12 px-2 py-1">
                                                Unpaid Leave
                                            </Badge>
                                        )}
                                        {details.is_special_leave && (
                                            <Badge bg="warning-subtle" className="text-warning-emphasis border border-warning-subtle fs-12 px-2 py-1">
                                                Special Leave
                                            </Badge>
                                        )}
                                        <StatusBadge value={details.is_active} />
                                    </div>
                                }
                            >
                                <DetailsField label="Leave Type Name" value={details.leave_type} xl={3} lg={4} />
                                <DetailsField label="Company" value={details.company_name} xl={3} lg={4} />
                                <DetailsField
                                    label="Leave Days Per Year"
                                    value={details.leave_days_per_year !== null && details.leave_days_per_year !== undefined ? `${details.leave_days_per_year} days` : '0 days'}
                                    fontMonospace
                                    xl={3}
                                    lg={4}
                                />
                                <DetailsField
                                    label="Max Carry Forward Days"
                                    value={details.max_carry_forward_days !== null && details.max_carry_forward_days !== undefined ? `${details.max_carry_forward_days} days` : '0 days'}
                                    fontMonospace
                                    xl={3}
                                    lg={4}
                                />
                                <DetailsField label="Paid Status" xl={3} lg={4}>
                                    {renderBooleanBadge(details.is_paid, 'Paid', 'Unpaid', 'success', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Include Holidays & Weekends" xl={3} lg={4}>
                                    {renderBooleanBadge(details.include_holidays, 'Included', 'Excluded', 'info', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Allow Document Upload" xl={3} lg={4}>
                                    {renderBooleanBadge(details.allow_document_upload, 'Allowed', 'Not Allowed', 'primary', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Allow Previous / Backdated Date" xl={3} lg={4}>
                                    {renderBooleanBadge(details.allow_previous_date, 'Allowed', 'Not Allowed', 'warning', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Special Leave" xl={3} lg={4}>
                                    {renderBooleanBadge(details.is_special_leave, 'Special Leave', 'Standard Leave', 'warning', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Active Policy Status" xl={3} lg={4}>
                                    <StatusBadge value={details.is_active} />
                                </DetailsField>
                            </DetailsCard>
                        </Col>

                        {/* 2. Signatory & Approval Rules */}
                        <Col xl={12}>
                            <DetailsCard title="Approval & Signatory Hierarchy Rules">
                                <DetailsField label="Department Lead is First Signatory" xl={3} lg={6}>
                                    {renderBooleanBadge(details.is_department_lead_first_signatory, 'Yes', 'No', 'primary', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Line Manager is First Signatory" xl={3} lg={6}>
                                    {renderBooleanBadge(details.is_line_manager_first_signatory, 'Yes', 'No', 'primary', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Skip Line Manager if in Signatories" xl={3} lg={6}>
                                    {renderBooleanBadge(details.skip_line_manager_if_in_signatory, 'Skip', 'Do Not Skip', 'warning', 'secondary')}
                                </DetailsField>
                                <DetailsField label="Skip Department Lead if in Signatories" xl={3} lg={6}>
                                    {renderBooleanBadge(details.skip_department_lead_if_in_signatory, 'Skip', 'Do Not Skip', 'warning', 'secondary')}
                                </DetailsField>
                            </DetailsCard>
                        </Col>

                        {/* 3. Earned Leave & Encashment Policy */}
                        <Col xl={12}>
                            <DetailsCard
                                title="Earned Leave & Encashment Settings"
                                titleTrailing={
                                    renderBooleanBadge(details.include_earned_leave, 'Enabled', 'Disabled', 'success', 'secondary')
                                }
                            >
                                <DetailsField label="Earned Leave Enabled" xl={3} lg={4}>
                                    {renderBooleanBadge(details.include_earned_leave, 'Yes', 'No', 'success', 'secondary')}
                                </DetailsField>
                                <DetailsField
                                    label="Employee Eligibility (Service Months)"
                                    value={details.employee_eligibilty ? `${details.employee_eligibilty} months` : '—'}
                                    fontMonospace
                                    xl={3}
                                    lg={4}
                                />
                                <DetailsField
                                    label="Max Earned Leave Balance"
                                    value={details.max_earned_leave_balance ? `${details.max_earned_leave_balance} days` : 'No Limit'}
                                    fontMonospace
                                    xl={3}
                                    lg={4}
                                />
                                <DetailsField
                                    label="Max Encashment Requests / Year"
                                    value={details.encashment_requests_per_year !== null && details.encashment_requests_per_year !== undefined ? `${details.encashment_requests_per_year} requests` : '—'}
                                    fontMonospace
                                    xl={3}
                                    lg={4}
                                />
                                <DetailsField
                                    label="Encashment Policy"
                                    value={details.encashment_policy || '—'}
                                    fontMonospace
                                    xl={3}
                                    lg={4}
                                />
                                {(details.number_of_days || details.leave_earned_for_number_of_days) && (
                                    <Col xl={12} lg={12}>
                                        <div className="p-2.5 rounded bg-info bg-opacity-10 border border-info border-opacity-25 d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18 flex-shrink-0" />
                                            <span className="fs-13 text-dark">
                                                <strong>Accrual Ratio: </strong>
                                                Earns <strong>{details.leave_earned_for_number_of_days || 1} day</strong> of leave for every <strong>{details.number_of_days || 0} working days</strong>.
                                            </span>
                                        </div>
                                    </Col>
                                )}
                            </DetailsCard>
                        </Col>

                        {/* 4. Terms and Conditions */}
                        {details.terms_and_conditions && (
                            <Col xl={12}>
                                <DetailsCard title="Terms & Conditions">
                                    <Col xl={12} lg={12}>
                                        <div className="p-3 rounded border bg-light-subtle text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                                            {details.terms_and_conditions}
                                        </div>
                                    </Col>
                                </DetailsCard>
                            </Col>
                        )}


                    </Row>

                    <EditLeavePolicyModal
                        show={editModal.open}
                        onHide={editModal.hide}
                        onSubmit={handleUpdate}
                        record={details}
                        submitting={submitting}
                        formErrors={formErrors}
                    />
                </>
            )}
        </PageAccessGuard>
    );
};

export default LeavePolicyDetailsPage;
