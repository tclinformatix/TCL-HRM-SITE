'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Row, Col, Card, CardHeader, CardBody, ProgressBar } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import useModulePermissions from '@/hooks/useModulePermissions';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useModal } from '@/hooks/useModalView';

import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SignatoryCard from '@/components/signatory/SignatoryCard';
import EditAdvanceRequestModal from '../modals/EditAdvanceRequestModal';
import { employeeSalaryAdvanceRequestApi } from '../utils/employeeSalaryAdvanceRequestApi';

const EmployeeSalaryAdvanceRequestDetailPage = () => {
    const { id } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const companyQuery = searchParams.get('company') || '';

    const FEATURE_NAME = 'employee-salary-advance-request';
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME);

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

    // Repayment progress calculation
    const progress = useMemo(() => {
        if (!record) return 0;
        return ((parseFloat(record.total_recovered || 0) / parseFloat(record.advance_amount || 1)) * 100) || 0;
    }, [record]);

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
                    can={can}
                    api={employeeSalaryAdvanceRequestApi}
                    modelName="Salary Advance Request"
                    onBack={() => router.push(`/employees/employee-salary-advance-request${companyQuery ? `?company=${companyQuery}` : ''}`)}
                    isEditing={false}
                    setIsEditing={editModal.show}
                    canUpdate={record?.can_edit && can.update}
                    canDelete={record?.can_delete && can.delete}
                    onDeleteSuccess={() => {
                        router.push(`/employees/employee-salary-advance-request${companyQuery ? `?company=${companyQuery}` : ''}`);
                    }}
                />

                {record && (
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
                            </DetailsCard>
                        </Col>

                        {/* Repayment deduction progress bar card */}
                        {record.status !== 'PENDING' && record.status !== 'REJECTED' && (
                            <Col xl={12}>
                                <Card className="border shadow-none mb-0">
                                    <CardHeader className="bg-light py-2">
                                        <h6 className="mb-0 d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:chart-2-bold-duotone" className="text-primary fs-18" />
                                            Deduction & Recovery Progress
                                        </h6>
                                    </CardHeader>
                                    <CardBody className="p-3">
                                        <Row className="g-3 text-center mb-3">
                                            <Col sm={4}>
                                                <small className="text-muted d-block">Total Recovered</small>
                                                <h5 className="text-success mb-0 font-monospace">
                                                    {formatCurrency(record.total_recovered)}
                                                </h5>
                                            </Col>
                                            <Col sm={4}>
                                                <small className="text-muted d-block">Remaining Balance</small>
                                                <h5 className="text-warning mb-0 font-monospace">
                                                    {formatCurrency(record.remaining_balance)}
                                                </h5>
                                            </Col>
                                            <Col sm={4}>
                                                <small className="text-muted d-block">Progress</small>
                                                <h5 className="text-primary mb-0 font-monospace">
                                                    {progress.toFixed(1)}%
                                                </h5>
                                            </Col>
                                        </Row>
                                        <ProgressBar
                                            now={progress}
                                            style={{ height: '8px' }}
                                            variant={record.remaining_balance === '0.00' || parseFloat(record.remaining_balance) === 0 ? 'success' : 'info'}
                                        />
                                    </CardBody>
                                </Card>
                            </Col>
                        )}

                        {/* Signatories layers card */}
                        <Col xl={12}>
                            <SignatoryCard
                                signatory_details={record.signatory_details?.data || {}}
                                signatory_history={record.signatory_history || {}}
                                objectId={record.id}
                                taskId={record.signatory_details?.task_content_type_id}
                                modelName="salaryadvance"
                                status={record.status}
                                uiPermissions={can}
                                onActionSuccess={fetchRecord}
                                isHrm={true}
                            />
                        </Col>
                    </Row>
                )}

                {record && editModal.open && (
                    <EditAdvanceRequestModal
                        show={editModal.open}
                        onHide={editModal.hide}
                        onSubmit={handleEditSubmit}
                        record={record}
                        companies={companies}
                        preselectedCompany={record.employee_details?.company_name || record.company}
                        submitting={submitting}
                        formErrors={formErrors}
                    />
                )}
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default EmployeeSalaryAdvanceRequestDetailPage;
