'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Row, Col, Card, CardBody, Form, Modal } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import EditBonusRecordModal from '../modals/EditBonusRecordModal';

const FEATURE_NAME = 'bonus-records';

export default function BonusRecordDetailsPage() {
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
    const [submittingEdit, setSubmittingEdit] = useState(false);

    // Workflow actions loading and modal states
    const [actionSubmitting, setActionSubmitting] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false);
    const [actionRemarks, setActionRemarks] = useState('');

    const editModal = useModal();

    // Fetch Record Details
    const fetchDetails = useCallback(async () => {
        if (!recordId) return;
        setLoading(true);
        try {
            const data = await bonusRecordsApi.getById(recordId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load bonus record details.', 'danger');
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
        setSubmittingEdit(true);
        try {
            await bonusRecordsApi.update(id, payload);
            showToast('Bonus record updated successfully.', 'success');
            editModal.hide();
            await fetchDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update bonus record.', 'danger');
        } finally {
            setSubmittingEdit(false);
        }
    };

    // Handle Approve
    const handleConfirmApprove = async () => {
        setActionSubmitting(true);
        try {
            await bonusRecordsApi.approve(recordId, actionRemarks);
            showToast('Bonus record approved successfully.', 'success');
            setShowApproveModal(false);
            setActionRemarks('');
            await fetchDetails();
        } catch (err) {
            showToast(err.message || 'Failed to approve bonus record.', 'danger');
        } finally {
            setActionSubmitting(false);
        }
    };

    // Handle Reject
    const handleConfirmReject = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!actionRemarks.trim()) {
            showToast('Please provide a reason for rejection.', 'warning');
            return;
        }
        setActionSubmitting(true);
        try {
            await bonusRecordsApi.reject(recordId, actionRemarks.trim());
            showToast('Bonus record rejected successfully.', 'success');
            setShowRejectModal(false);
            setActionRemarks('');
            await fetchDetails();
        } catch (err) {
            showToast(err.message || 'Failed to reject bonus record.', 'danger');
        } finally {
            setActionSubmitting(false);
        }
    };

    // Handle Mark as Paid
    const handleConfirmMarkAsPaid = async () => {
        setActionSubmitting(true);
        try {
            await bonusRecordsApi.markAsPaid(recordId);
            showToast('Bonus record marked as paid successfully.', 'success');
            setShowMarkAsPaidModal(false);
            await fetchDetails();
        } catch (err) {
            showToast(err.message || 'Failed to mark bonus record as paid.', 'danger');
        } finally {
            setActionSubmitting(false);
        }
    };

    // Handle Delete Navigation
    const handleDeleteSuccess = () => {
        router.push('/salary/bonus-records');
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
                    <h5 className="text-muted">Bonus Record not found.</h5>
                </div>
            </PageAccessGuard>
        );
    }

    const employee = details?.employee_details || {};
    const bonusType = details?.bonus_type_details || {};
    const payPeriod = details?.pay_period_details || {};
    const approvedBy = details?.approved_by_details || {};

    const employeeName = employee.employee_full_name || 'Employee';
    const employeeId = employee.employee_id || details?.employee || '—';
    const bonusName = bonusType.bonus_name || 'Bonus';
    const companyName = employee.company_name || '—';

    // Standalone workflow actions rendered outside the Actions dropdown
    const standaloneActions = (
        <>
            {details?.can_approve && (
                <AppButton
                    variant="success"
                    size="sm"
                    icon="solar:check-circle-broken"
                    onClick={() => {
                        setActionRemarks('');
                        setShowApproveModal(true);
                    }}
                    disabled={actionSubmitting}
                >
                    Approve
                </AppButton>
            )}

            {details?.can_reject && (
                <AppButton
                    variant="danger"
                    size="sm"
                    icon="solar:close-circle-broken"
                    onClick={() => {
                        setActionRemarks('');
                        setShowRejectModal(true);
                    }}
                    disabled={actionSubmitting}
                >
                    Reject
                </AppButton>
            )}

            {details?.can_mark_as_paid && (
                <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:wallet-money-broken"
                    onClick={() => setShowMarkAsPaidModal(true)}
                    disabled={actionSubmitting}
                >
                    Mark as Paid
                </AppButton>
            )}
        </>
    );

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Bonus Record Details" subName="Salary Administration" />

            {/* Standard Details Page Header */}
            <DetailsPageHeader
                record={{
                    ...details,
                    name: `${employeeName} - ${bonusName}`,
                }}
                title={`${employeeName} - ${bonusName}`}
                subTitle={`ID: ${employeeId} • Period: ${payPeriod.period_name || '—'} • Company: ${companyName}`}
                customStatus={details.status}
                can={can}
                canUpdate={can.update && details.can_edit}
                canDelete={can.delete && details.can_delete}
                standaloneActions={standaloneActions}
                api={bonusRecordsApi}
                modelName="Bonus Record"
                fallbackUrl="/salary/bonus-records"
                setIsEditing={editModal.show}
                onDeleteSuccess={handleDeleteSuccess}
                historyFetchData={() => bonusRecordsApi.getHistory(recordId)}
            />

            {/* Top KPI Metric Cards */}
            <Row className="g-3 mb-3">
                <Col xs={12} sm={6} lg={3}>
                    <Card className="border shadow-none h-100">
                        <CardBody className="p-3">
                            <div className="d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="text-muted fs-12 fw-medium text-uppercase d-block mb-1">
                                        Bonus Amount
                                    </span>
                                    <h4 className="mb-0 text-dark fw-bold font-monospace">
                                        {formatCurrency(details.bonus_amount)}
                                    </h4>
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
                                        Calculated Amount
                                    </span>
                                    <h4 className="mb-0 text-dark fw-bold font-monospace">
                                        {formatCurrency(details.calculated_amount)}
                                    </h4>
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
                                        Record Status
                                    </span>
                                    <div className="mt-1">
                                        <StatusBadge
                                            value={details.status}
                                            status_display={details.status_display}
                                        />
                                    </div>
                                </div>
                                <div className="avatar-sm rounded-circle bg-info-subtle text-info d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:shield-check-broken" className="fs-20" />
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
                                        Effective Bonus Date
                                    </span>
                                    <h5 className="mb-0 text-dark fw-bold font-monospace">
                                        {formatDateText(details.bonus_date)}
                                    </h5>
                                </div>
                                <div className="avatar-sm rounded-circle bg-warning-subtle text-warning d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:calendar-date-broken" className="fs-20" />
                                </div>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Specifications Details Grid */}
            <Row className="g-3">
                {/* 1. Employee Profile Card */}
                <Col xl={6} lg={6} md={12}>
                    <DetailsCard title="Employee Profile" className="h-100">
                        <DetailsField
                            label="Employee Full Name"
                            value={employee.employee_full_name}
                            xl={12}
                            lg={12}
                            md={12}
                        />
                        <DetailsField
                            label="Employee ID"
                            value={employee.employee_id}
                            fontMonospace
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Company"
                            value={employee.company_name}
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Department"
                            value={employee.department}
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Designation"
                            value={employee.designation}
                            xl={6}
                            lg={6}
                            md={6}
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Bonus Specification Card */}
                <Col xl={6} lg={6} md={12}>
                    <DetailsCard title="Bonus Details & Calculation" className="h-100">
                        <DetailsField
                            label="Bonus Name"
                            value={bonusType.bonus_name}
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Bonus Code"
                            value={bonusType.bonus_code}
                            fontMonospace
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Calculation Type"
                            value={bonusType.calculation_type}
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Tax Treatment"
                            value={bonusType.is_taxable ? 'Taxable' : 'Non-Taxable'}
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        {bonusType.percentage && (
                            <DetailsField
                                label="Percentage Rate"
                                value={`${bonusType.percentage}% of Base Salary`}
                                fontMonospace
                                xl={6}
                                lg={6}
                                md={6}
                            />
                        )}
                        <DetailsField
                            label="Awarded Bonus Amount"
                            value={formatCurrency(details.bonus_amount)}
                            fontMonospace
                            className="text-success fw-bold"
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="System Calculated Amount"
                            value={formatCurrency(details.calculated_amount)}
                            fontMonospace
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Bonus Effective Date"
                            value={formatDateText(details.bonus_date)}
                            fontMonospace
                            xl={6}
                            lg={6}
                            md={6}
                        />
                    </DetailsCard>
                </Col>

                {/* 3. Pay Period Schedule */}
                <Col xl={6} lg={6} md={12}>
                    <DetailsCard title="Pay Period Schedule" className="h-100">
                        <DetailsField
                            label="Period Name"
                            value={payPeriod.period_name}
                            xl={12}
                            lg={12}
                            md={12}
                        />
                        <DetailsField
                            label="Period Start Date"
                            value={payPeriod.start_date ? formatDateText(payPeriod.start_date) : '—'}
                            fontMonospace
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Period End Date"
                            value={payPeriod.end_date ? formatDateText(payPeriod.end_date) : '—'}
                            fontMonospace
                            xl={6}
                            lg={6}
                            md={6}
                        />
                    </DetailsCard>
                </Col>

                {/* 4. Lifecycle & Audit Record */}
                <Col xl={6} lg={6} md={12}>
                    <DetailsCard title="Lifecycle & Audit Record" className="h-100">
                        <DetailsField
                            label="Approved By"
                            value={approvedBy.employee_full_name || approvedBy.name || (details.approved_at ? 'System Admin' : 'Pending')}
                            xl={6}
                            lg={6}
                            md={6}
                        />
                        <DetailsField
                            label="Approved At"
                            value={details.approved_at ? formatDateText(details.approved_at) : 'Not Approved Yet'}
                            fontMonospace
                            xl={6}
                            lg={6}
                            md={6}
                        />

                        <DetailsField
                            label="Remarks / Justification"
                            value={details.remarks || 'No remarks recorded.'}
                            xl={12}
                            lg={12}
                            md={12}
                        />
                    </DetailsCard>
                </Col>
            </Row>

            {/* Edit Modal */}
            <EditBonusRecordModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submittingEdit}
            />

            {/* Approve Confirmation Modal */}
            <Modal
                show={showApproveModal}
                onHide={() => !actionSubmitting && setShowApproveModal(false)}
                centered
            >
                <Modal.Header closeButton={!actionSubmitting}>
                    <Modal.Title className="fs-16 fw-bold text-success d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:check-circle-broken" className="fs-20" />
                        Approve Bonus Record
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="fs-13 text-dark mb-3">
                        Are you sure you want to approve this bonus record of{' '}
                        <strong>{formatCurrency(details.bonus_amount)}</strong> for{' '}
                        <strong>{employeeName}</strong>?
                    </p>
                    <Form.Group>
                        <Form.Label className="fs-12 text-muted mb-1">
                            Approval Remarks <span className="text-muted">(Optional)</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            value={actionRemarks}
                            onChange={(e) => setActionRemarks(e.target.value)}
                            placeholder="Optional approval notes..."
                            disabled={actionSubmitting}
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer className="py-2">
                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => setShowApproveModal(false)}
                        disabled={actionSubmitting}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="success"
                        size="sm"
                        onClick={handleConfirmApprove}
                        loading={actionSubmitting}
                    >
                        Confirm Approval
                    </AppButton>
                </Modal.Footer>
            </Modal>

            {/* Reject Modal */}
            <Modal
                show={showRejectModal}
                onHide={() => !actionSubmitting && setShowRejectModal(false)}
                centered
            >
                <Form onSubmit={handleConfirmReject}>
                    <Modal.Header closeButton={!actionSubmitting}>
                        <Modal.Title className="fs-16 fw-bold text-danger d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:close-circle-broken" className="fs-20" />
                            Reject Bonus Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <p className="fs-13 text-dark mb-3">
                            You are about to reject the bonus record of{' '}
                            <strong>{formatCurrency(details.bonus_amount)}</strong> for{' '}
                            <strong>{employeeName}</strong>.
                        </p>
                        <Form.Group>
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Rejection Reason <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={actionRemarks}
                                onChange={(e) => setActionRemarks(e.target.value)}
                                placeholder="Specify the reason for rejection..."
                                disabled={actionSubmitting}
                                required
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer className="py-2">
                        <AppButton
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => setShowRejectModal(false)}
                            disabled={actionSubmitting}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            size="sm"
                            type="submit"
                            loading={actionSubmitting}
                            disabled={actionSubmitting || !actionRemarks.trim()}
                        >
                            Confirm Rejection
                        </AppButton>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Mark as Paid Confirmation Modal */}
            <Modal
                show={showMarkAsPaidModal}
                onHide={() => !actionSubmitting && setShowMarkAsPaidModal(false)}
                centered
            >
                <Modal.Header closeButton={!actionSubmitting}>
                    <Modal.Title className="fs-16 fw-bold text-success d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:wallet-money-broken" className="fs-20" />
                        Mark Bonus as Paid
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p className="fs-13 text-dark mb-0">
                        Are you sure you want to mark this bonus record of{' '}
                        <strong>{formatCurrency(details.bonus_amount)}</strong> for{' '}
                        <strong>{employeeName}</strong> as <strong>Paid</strong>?
                    </p>
                </Modal.Body>
                <Modal.Footer className="py-2">
                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        onClick={() => setShowMarkAsPaidModal(false)}
                        disabled={actionSubmitting}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="success"
                        size="sm"
                        onClick={handleConfirmMarkAsPaid}
                        loading={actionSubmitting}
                    >
                        Confirm Mark as Paid
                    </AppButton>
                </Modal.Footer>
            </Modal>
        </PageAccessGuard>
    );
}
