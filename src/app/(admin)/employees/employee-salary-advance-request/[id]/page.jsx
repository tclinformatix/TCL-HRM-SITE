'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Row, Col } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';

import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton';
import EditAdvanceRequestModal from '../modals/EditAdvanceRequestModal';
import { employeeSalaryAdvanceRequestApi } from '../utils/employeeSalaryAdvanceRequestApi';
import AdvanceDeductionBreakdown from '../components/AdvanceDeductionBreakdown';
import DownloadApplicationButton from '@/components/application-templates/DownloadApplicationButton';

const EmployeeSalaryAdvanceRequestDetailPage = () => {
    const { id } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const companyQuery = searchParams.get('company') || '';

    const FEATURE_NAME = 'employee-salary-advance-request';
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'delete',
        'audit-view',
        'submit'
    ]);

    const [record, setRecord] = useState(null);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState(null);

    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});

    const editModal = useModal();

    // Fetch detail record
    const fetchRecord = useCallback(async () => {
        setLoading(true);
        setApiError(null);
        try {
            const [detailData, utilsData] = await Promise.all([
                employeeSalaryAdvanceRequestApi.getById(id),
                employeeSalaryAdvanceRequestApi.getUtils({ static: 'true' }).catch(() => ({ companies: [] }))
            ]);
            setRecord(detailData);
            setCompanies(utilsData.companies || []);
        } catch (error) {
            setApiError(error.message || 'Failed to load details.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) {
            fetchRecord();
        }
    }, [id, fetchRecord]);

    // Save editing form changes from modal
    const handleEditSubmit = async (recordId, payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await employeeSalaryAdvanceRequestApi.update(recordId, payload);
            editModal.hide();
            showToast('Salary advance request updated successfully!', 'success');
            await fetchRecord();
        } catch (error) {
            try {
                if (error.message.startsWith('{') || error.message.startsWith('[')) {
                    setFormErrors(JSON.parse(error.message));
                } else {
                    setFormErrors({ error: error.message });
                }
            } catch {
                setFormErrors({ error: error.message });
            }
        } finally {
            setSubmitting(false);
        }
    };





    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || loading}
                subName="Employee Self Service"
                title="Salary Advance Request Details"
            >
                <DetailsPageHeader
                    record={record}
                    title={record ? `Salary Advance - ${record.employee_full_name || record.employee_details?.employee_full_name}` : 'Salary Advance Request Details'}
                    subTitle={record ? `${formatCurrency(record?.advance_amount)}` : ''}
                    can={can}
                    api={employeeSalaryAdvanceRequestApi}
                    modelName="Salary Advance Request"
                    onBack={() => router.push(`/employees/employee-salary-advance-request${companyQuery ? `?company=${companyQuery}` : ''}`)}
                    isEditing={false}
                    setIsEditing={editModal.show}
                    canUpdate={record?.can_edit && can.update}
                    canDelete={record?.can_delete && can.delete}
                    canSubmit={record?.can_submit}
                    extraActions={(
                        <DownloadApplicationButton
                            basePath="/api/service_payroll/salary-advances/employee"
                            recordId={record?.id}
                        />
                    )}
                    onDeleteSuccess={() => {
                        router.push(`/employees/employee-salary-advance-request${companyQuery ? `?company=${companyQuery}` : ''}`);
                    }}
                    onWorkflowSuccess={fetchRecord}
                />

                {record && (
                    <>
                        <Row className="gy-4 mt-1">
                            <Col xl={12}>
                                <DetailsCard title="Advance Request Specifications">
                                    <DetailsField label="Employee ID" value={record.employee_details?.employee_id || record.employee} />
                                    <DetailsField label="Full Name" value={record.employee_details?.employee_full_name || record.employee_full_name} />
                                    <DetailsField label="Company" value={record.employee_details?.company_name} />
                                    <DetailsField label="Advance Amount">
                                        <span className="fw-bold text-success font-monospace">
                                            {formatCurrency(record.advance_amount)}
                                        </span>
                                    </DetailsField>
                                    <DetailsField label="Advance Date" value={formatDate(record.advance_date, '—')} />
                                    <DetailsField label="Recovery Start Period" value={record.recovery_period_name || '—'} />
                                    <DetailsField label="Recovery Installments" value={record.recovery_installments ? `${record.recovery_installments} Month(s)` : '—'} />
                                    <DetailsField label="Installment Amount">
                                        <span className="fw-medium text-danger font-monospace">
                                            {formatCurrency(record.installment_amount)}
                                        </span>
                                    </DetailsField>
                                    <DetailsField label="Reason" value={record.reason} xl={6} lg={6} />
                                    <DetailsField label="Remarks" value={record.remarks} xl={6} lg={6} />

                                    <Col xs={12}>
                                        <hr className="my-2" />
                                        <div className="d-flex justify-content-end">
                                            <SignatoryApprovalButton
                                                signatory_details={record.signatory_details || {}}
                                                signatory_history={record.signatory_history || {}}
                                                objectId={record.id}
                                                modelName="salaryadvance"
                                                status={record.status}
                                                uiPermissions={can}
                                                onActionSuccess={fetchRecord}
                                                isHrm={true}
                                            />
                                        </div>
                                    </Col>
                                </DetailsCard>
                            </Col>
                        </Row>

                        {/* Creator Information */}
                        {record?.created_by_info && Object.keys(record.created_by_info).length > 0 && (
                            <Row className="gy-4 mt-1">
                                <Col xl={12}>
                                    <DetailsCard title="Creator Information">
                                        <DetailsField
                                            label="Name"
                                            value={record.created_by_info.employee_full_name}
                                            xl={3} lg={3} md={6} sm={12}
                                        />
                                        <DetailsField
                                            label="Employee ID"
                                            value={record.created_by_info.employee_id}
                                            fontMonospace
                                            xl={3} lg={3} md={6} sm={12}
                                        />
                                        <DetailsField
                                            label="Designation"
                                            value={record.created_by_info.employee_designation}
                                            xl={3} lg={3} md={6} sm={12}
                                        />
                                        <DetailsField
                                            label="Department"
                                            value={record.created_by_info.employee_department}
                                            xl={3} lg={3} md={6} sm={12}
                                        />
                                    </DetailsCard>
                                </Col>
                            </Row>
                        )}

                        <Row className="gy-4 mt-1">
                            {/* Advance Breakdown Card */}
                            {record.advance_breakdown && (
                                <Col xl={12}>
                                    <AdvanceDeductionBreakdown breakdown={record.advance_breakdown} />
                                </Col>
                            )}
                        </Row>
                    </>
                )}

                {record && editModal.open && (
                    <EditAdvanceRequestModal
                        show={editModal.open}
                        onHide={editModal.hide}
                        onSubmit={handleEditSubmit}
                        record={record}
                        companies={companies}
                        preselectedCompany={searchParams.get('company') || searchParams.get('company_id') || record?.employee_details?.company_id || record?.company_id || record?.company}
                        submitting={submitting}
                        formErrors={formErrors}
                    />
                )}
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeSalaryAdvanceRequestDetailPage;
