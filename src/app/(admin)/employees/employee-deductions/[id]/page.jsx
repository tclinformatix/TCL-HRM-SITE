'use client';

import { useCallback, useEffect, useState } from 'react';
import { Col, Row, Badge } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { guideAnchor } from '@/guidance/anchor';

import { employeeDeductionApi } from '../utils/employeeDeductionApi';
import EditEmployeeDeductionModal from '../modals/EditEmployeeDeductionModal';

const FEATURE_NAME = 'employee-deductions';

export default function EmployeeDeductionDetailsPage() {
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
    const [deductionTypeOptions, setDeductionTypeOptions] = useState([]);
    const editModal = useModal();

    const searchParams = useSearchParams();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await employeeDeductionApi.getById(recordId);
            setDetails(data);

            const companyId =
                searchParams.get('company_id') ||
                searchParams.get('company') ||
                data?.company_id ||
                data?.company ||
                data?.employee_details?.company_id;

            if (companyId) {
                try {
                    const res = await employeeDeductionApi.getUtils({
                        deduction_type: 'true',
                        company_id: companyId,
                    });
                    const rawList =
                        res?.deduction_type?.results ||
                        (Array.isArray(res?.deduction_type) ? res.deduction_type : []);
                    const opts = rawList.map((item) => ({
                        value: String(item.id),
                        label: `${item.deduction_name} (${item.deduction_code})`,
                    }));
                    setDeductionTypeOptions(opts);
                } catch (err) {
                    console.warn('[EmployeeDeductionDetailsPage] Failed to load company deduction types:', err);
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to load employee deduction details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId, searchParams]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await employeeDeductionApi.update(id, payload);
            showToast('Employee deduction updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update employee deduction.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Employees"
                title="Employee Deduction Details"
                message="Loading employee deduction details..."
            />
        );
    }

    const employee = details?.employee_details || {};
    const employeeName = employee?.employee_full_name || 'Employee';
    const employeeId = details?.employee || employee?.employee_id || '';
    const deduction = details?.deduction_type_details || {};
    const deductionName = deduction?.deduction_name || details?.deduction_name || 'Deduction';
    const deductionCode = deduction?.deduction_code || details?.deduction_code || '';
    const isStatutory = String(deduction?.category || details?.deduction_category).toUpperCase() === 'STATUTORY';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title={`${employeeName} - ${deductionName}`} />

            {/* Standard Details Page Header */}
            <DetailsPageHeader
                guideKey="employee-deductions/detail"
                guideId="employee-deductions/detail.header"
                record={details}
                title={`${employeeName} - ${deductionName}`}
                subTitle={`ID: ${employeeId || '—'} | Code: ${deductionCode || '—'} | Effective: ${details?.effective_from ? formatDateText(details.effective_from) : '—'}`}
                status={details?.is_active ? 'ACTIVE' : 'INACTIVE'}
                can={can}
                api={employeeDeductionApi}
                modelName="Employee Deduction"
                setIsEditing={editModal.show}
                fallbackUrl="/employees/employee-deductions"
                onDeleteSuccess={() => {
                    router.push('/employees/employee-deductions');
                }}
                historyFetchData={() => employeeDeductionApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Employee Profile Card */}
                <Col xl={12} {...guideAnchor('employee-deductions/detail.employee_profile')}>
                    <DetailsCard
                        title="Employee Profile"
                        titleIcon="solar:user-id-broken"
                    >
                        <DetailsField label="Full Name" value={employeeName} />
                        <DetailsField label="Employee ID" value={employeeId} fontMonospace />
                        <DetailsField
                            label="Company"
                            value={employee?.company_name || '—'}
                        />
                        <DetailsField
                            label="Department"
                            value={employee?.department || '—'}
                        />
                        <DetailsField
                            label="Designation"
                            value={employee?.designation || '—'}
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Deduction Specifications Card */}
                <Col xl={12} {...guideAnchor('employee-deductions/detail.deduction_specifications')}>
                    <DetailsCard
                        title="Deduction Specifications"
                        titleIcon="solar:hand-money-broken"
                    >
                        <DetailsField label="Deduction Item" value={deductionName} />
                        <DetailsField label="Deduction Code" value={deductionCode} fontMonospace />
                        <DetailsField
                            label="Assigned Amount"
                            value={formatCurrency(details?.amount)}
                            fontMonospace
                        />
                        <DetailsField
                            label="Override Amount"
                            value={formatCurrency(details?.override_amount || details?.amount)}
                            fontMonospace
                        />
                        <DetailsField
                            label="Default Base Amount"
                            value={formatCurrency(deduction?.default_amount)}
                            fontMonospace
                        />
                        <DetailsField
                            label="Max Deduction Limit"
                            value={formatCurrency(details?.max_deduction_amount || deduction?.max_deduction_amount)}
                            fontMonospace
                        />
                        {details?.override_max_deduction_amount && (
                            <DetailsField
                                label="Override Max Limit"
                                value={formatCurrency(details.override_max_deduction_amount)}
                                fontMonospace
                            />
                        )}
                        <DetailsField label="Category">
                            <Badge
                                bg={isStatutory ? 'danger-subtle' : 'info-subtle'}
                                className={`border ${isStatutory ? 'text-danger border-danger-subtle' : 'text-info border-info-subtle'} px-2 py-1 fs-11`}
                            >
                                {deduction?.category || details?.deduction_category || 'GENERAL'}
                            </Badge>
                        </DetailsField>
                        <DetailsField label="Calculation Type">
                            <span className="badge bg-light text-secondary border px-2 py-1 fs-12 font-monospace">
                                {deduction?.calculation_type || details?.calculation_type || 'FIXED'}
                            </span>
                        </DetailsField>
                        <DetailsField label="Mandatory Deduction">
                            {deduction?.is_mandatory ? (
                                <Badge bg="danger-subtle" className="text-danger border border-danger-subtle px-2 py-1 fs-11">
                                    Mandatory
                                </Badge>
                            ) : (
                                <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle px-2 py-1 fs-11">
                                    Optional / Voluntary
                                </Badge>
                            )}
                        </DetailsField>
                        <DetailsField label="Active Status">
                            <StatusBadge value={details?.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 3. Validity & Timeline Card */}
                <Col xl={12} {...guideAnchor('employee-deductions/detail.validity_timeline')}>
                    <DetailsCard
                        title="Validity & Timeline"
                        titleIcon="solar:calendar-date-broken"
                    >
                        <DetailsField
                            label="Effective From"
                            value={details?.effective_from ? formatDateText(details.effective_from) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Effective To"
                            value={details?.effective_to ? formatDateText(details.effective_to) : 'Present / Open-ended'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Remarks"
                            value={details?.remarks || '—'}
                        />
                        <DetailsField
                            label="Record Created At"
                            value={details?.created_at ? formatDateText(details.created_at) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Last Updated At"
                            value={details?.updated_at ? formatDateText(details.updated_at) : '—'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Modal Dialog */}
            <EditEmployeeDeductionModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                deductionTypeOptions={
                    deductionTypeOptions.length > 0
                        ? deductionTypeOptions
                        : details?.deduction_type_details?.id
                        ? [
                              {
                                  value: String(details.deduction_type_details.id),
                                  label: `${details.deduction_type_details.deduction_name} (${details.deduction_type_details.deduction_code})`,
                              },
                          ]
                        : []
                }
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
