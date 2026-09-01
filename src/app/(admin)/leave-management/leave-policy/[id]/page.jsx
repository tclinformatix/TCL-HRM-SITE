'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import LoadingComponent from '@/components/ui/LoadingComponent';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import EditLeavePolicyModal from '../modals/EditLeavePolicyModal';
import ApprovalWorkflowConfig from '../components/ApprovalWorkflowConfig';

const LeavePolicyDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const companyId = searchParams.get('company_id');

    const id = params?.id;
    const { loading: permissionsLoading, can } = useModulePermissions('leave-policy', [
        'view', 'update', 'delete', 'audit-view',
    ]);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const editModal = useModal();

    const fetchPolicyDetails = useCallback(async () => {
        if (!id) return;
        setPageLoading(true);
        try {
            const data = await leavePolicyApi.getById(id);
            setDetails(data);
        } catch (error) {
            console.error('Failed to load leave policy details:', error);
            showToast(error.message || 'Failed to load policy details', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchPolicyDetails();
    }, [fetchPolicyDetails]);

    const handleBack = () => {
        router.push('/leave-management/leave-policy');
    };

    const handleUpdatePolicy = async (payload) => {
        setSubmitting(true);
        try {
            await leavePolicyApi.update(id, payload);
            showToast('Leave policy updated successfully', 'success');
            editModal.hide();
            fetchPolicyDetails();
        } catch (error) {
            console.error('Failed to update leave policy:', error);
            try {
                const parsed = JSON.parse(error.message);
                if (typeof parsed === 'object') {
                    const firstKey = Object.keys(parsed)[0];
                    const firstMsg = Array.isArray(parsed[firstKey]) ? parsed[firstKey][0] : parsed[firstKey];
                    showToast(`${firstKey}: ${firstMsg}`, 'danger');
                    return;
                }
            } catch (e) {
                // Ignore parse errors
            }
        } finally {
            setSubmitting(false);
        }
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
                                    <StatusBadge
                                        value={details.is_paid}
                                        status_display={details.is_paid ? 'Paid' : 'Unpaid'}
                                        variant={details.is_paid ? 'success' : 'secondary'}
                                    />
                                </DetailsField>
                                <DetailsField label="Include Holidays & Weekends" xl={3} lg={4}>
                                    <StatusBadge
                                        value={details.include_holidays}
                                        status_display={details.include_holidays ? 'Included' : 'Excluded'}
                                        variant={details.include_holidays ? 'success' : 'secondary'}
                                    />
                                </DetailsField>
                                <DetailsField label="Allow Document Upload" xl={3} lg={4}>
                                    <StatusBadge
                                        value={details.allow_document_upload}
                                        status_display={details.allow_document_upload ? 'Allowed' : 'Not Allowed'}
                                        variant={details.allow_document_upload ? 'success' : 'secondary'}
                                    />
                                </DetailsField>
                                <DetailsField label="Allow Previous / Backdated Date" xl={3} lg={4}>
                                    <StatusBadge
                                        value={details.allow_previous_date}
                                        status_display={details.allow_previous_date ? 'Allowed' : 'Not Allowed'}
                                        variant={details.allow_previous_date ? 'success' : 'secondary'}
                                    />
                                </DetailsField>
                                <DetailsField label="Special Leave" xl={3} lg={4}>
                                    <StatusBadge
                                        value={details.is_special_leave}
                                        status_display={details.is_special_leave ? 'Allowed' : 'Not Allowed'}
                                        variant={details.is_special_leave ? 'success' : 'secondary'}
                                    />
                                </DetailsField>
                                <DetailsField label="Active Policy Status" xl={3} lg={4}>
                                    <StatusBadge value={details.is_active} />
                                </DetailsField>
                            </DetailsCard>
                        </Col>

                        {/* 2. Terms and Conditions Card */}
                        {details.terms_and_conditions && (
                            <Col xl={12}>
                                <DetailsCard title="Terms and Conditions">
                                    <Col xl={12}>
                                        <div className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                                            {details.terms_and_conditions}
                                        </div>
                                    </Col>
                                </DetailsCard>
                            </Col>
                        )}

                        {/* 3. Earned Leave & Encashment Policy (Only shown if enabled) */}
                        {Boolean(details.include_earned_leave) && (
                            <Col xl={12}>
                                <DetailsCard
                                    title="Earned Leave & Encashment Settings"
                                >
                                    <DetailsField label="Earned Leave Enabled" xl={3} lg={4}>
                                        <StatusBadge
                                            value={details.include_earned_leave}
                                            status_display={details.include_earned_leave ? 'Enabled' : 'Disabled'}
                                            variant={details.include_earned_leave ? 'success' : 'secondary'}
                                        />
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
                                        value={details.encashment_policy ? `${details.encashment_policy}%` : '—'}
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
                        )}

                        {/* 4. Approval Workflow Configuration */}
                        <Col xl={12}>
                            <ApprovalWorkflowConfig formData={details} readOnly={true} />
                        </Col>
                    </Row>

                    {/* Edit Modal */}
                    <EditLeavePolicyModal
                        show={editModal.isOpen}
                        onHide={editModal.hide}
                        onSubmit={handleUpdatePolicy}
                        record={details}
                        submitting={submitting}
                    />
                </>
            )}
        </PageAccessGuard>
    );
};

export default LeavePolicyDetailsPage;
