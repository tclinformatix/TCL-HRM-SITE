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

import { employeeBenefitApi } from '../utils/employeeBenefitApi';
import EditEmployeeBenefitModal from '../modals/EditEmployeeBenefitModal';

const FEATURE_NAME = 'employee-allowances';

export default function EmployeeBenefitDetailsPage() {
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
    const [allowanceTypeOptions, setAllowanceTypeOptions] = useState([]);
    const editModal = useModal();

    const searchParams = useSearchParams();

    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await employeeBenefitApi.getById(recordId);
            setDetails(data);

            const companyId =
                searchParams.get('company_id') ||
                searchParams.get('company') ||
                data?.company_id ||
                data?.company ||
                data?.employee_details?.company_id;

            if (companyId) {
                try {
                    const res = await employeeBenefitApi.getUtils({
                        allowance_type: 'true',
                        company_id: companyId,
                    });
                    const rawList =
                        res?.allowance_type?.results ||
                        (Array.isArray(res?.allowance_type) ? res.allowance_type : []);
                    const opts = rawList.map((item) => ({
                        value: String(item.id),
                        label: `${item.allowance_name} (${item.allowance_code})`,
                    }));
                    setAllowanceTypeOptions(opts);
                } catch (err) {
                    console.warn('[EmployeeBenefitDetailsPage] Failed to load company allowance types:', err);
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to load employee benefit details.', 'danger');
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
            await employeeBenefitApi.update(id, payload);
            showToast('Employee benefit updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update employee benefit.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Employees"
                title="Employee Benefit Details"
                message="Loading employee benefit details..."
            />
        );
    }

    const employee = details?.employee_details || {};
    const employeeName = employee?.employee_full_name || 'Employee';
    const employeeId = details?.employee || employee?.employee_id || '';
    const allowance = details?.allowance_type_details || {};
    const allowanceName = allowance?.allowance_name || 'Benefit';
    const allowanceCode = allowance?.allowance_code || '';

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title={`${employeeName} - ${allowanceName}`} />

            {/* Standard Details Page Header */}
            <DetailsPageHeader
                guideKey="employee-allowances/detail"
                guideId="employee-allowances/detail.header"
                record={details}
                title={`${employeeName} - ${allowanceName}`}
                subTitle={`ID: ${employeeId || '—'} | Code: ${allowanceCode || '—'} | Effective: ${details?.effective_from ? formatDateText(details.effective_from) : '—'}`}
                status={details?.is_active ? 'ACTIVE' : 'INACTIVE'}
                can={can}
                api={employeeBenefitApi}
                modelName="Employee Benefit"
                setIsEditing={editModal.show}
                fallbackUrl="/employees/employee-benefits"
                onDeleteSuccess={() => {
                    router.push('/employees/employee-benefits');
                }}
                historyFetchData={() => employeeBenefitApi.getHistory(recordId)}
            />

            <Row className="g-3">
                {/* 1. Employee Profile Card */}
                <Col xl={12} {...guideAnchor('employee-allowances/detail.employee_profile')}>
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

                {/* 2. Benefit / Allowance Specifications Card */}
                <Col xl={12} {...guideAnchor('employee-allowances/detail.benefit_specifications')}>
                    <DetailsCard
                        title="Benefit Specifications"
                        titleIcon="solar:wallet-money-broken"
                    >
                        <DetailsField label="Benefit / Allowance" value={allowanceName} />
                        <DetailsField label="Allowance Code" value={allowanceCode} fontMonospace />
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
                            value={formatCurrency(allowance?.default_amount)}
                            fontMonospace
                        />
                        <DetailsField label="Calculation Type">
                            <span className="badge bg-light text-secondary border px-2 py-1 fs-12 font-monospace">
                                {allowance?.calculation_type || 'FIXED'}
                            </span>
                        </DetailsField>
                        <DetailsField label="Taxable Status">
                            {allowance?.is_taxable ? (
                                <Badge bg="warning-subtle" className="text-warning border border-warning-subtle px-2 py-1 fs-11">
                                    Taxable
                                </Badge>
                            ) : (
                                <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1 fs-11">
                                    Tax Exempt
                                </Badge>
                            )}
                        </DetailsField>
                        <DetailsField label="Mandatory Benefit">
                            {allowance?.is_mandatory ? (
                                <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1 fs-11">
                                    Mandatory
                                </Badge>
                            ) : (
                                <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle px-2 py-1 fs-11">
                                    Optional
                                </Badge>
                            )}
                        </DetailsField>
                        <DetailsField label="Active Status">
                            <StatusBadge value={details?.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* 3. Validity & Timeline Card */}
                <Col xl={12} {...guideAnchor('employee-allowances/detail.validity_timeline')}>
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
            <EditEmployeeBenefitModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                allowanceTypeOptions={
                    allowanceTypeOptions.length > 0
                        ? allowanceTypeOptions
                        : details?.allowance_type_details?.id
                        ? [
                              {
                                  value: String(details.allowance_type_details.id),
                                  label: `${details.allowance_type_details.allowance_name} (${details.allowance_type_details.allowance_code})`,
                              },
                          ]
                        : []
                }
                submitting={submitting}
            />
        </PageAccessGuard>
    );
}
