'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Badge, Col, Row, Card, CardBody } from 'react-bootstrap';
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
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { salaryStructureApi } from '../utils/salaryStructureApi';
import EditSalaryStructureModal from '../modals/EditSalaryStructureModal';
import CloneSalaryStructureModal from '../modals/CloneSalaryStructureModal';
import SalaryBreakdownModal from '../modals/SalaryBreakdownModal';
import ValidateSalaryStructureModal from '../modals/ValidateSalaryStructureModal';
import CompareSalaryStructuresModal from '../modals/CompareSalaryStructuresModal';

const FEATURE_NAME = 'salary-structures';

export default function SalaryStructureDetailsPage() {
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
    const [componentLookup, setComponentLookup] = useState({ allowances: [], deductions: [] });

    const editModal = useModal();
    const cloneModal = useModal();
    const breakdownModal = useModal();
    const validateModal = useModal();
    const compareModal = useModal();
    const [peerStructures, setPeerStructures] = useState([]);

    // 3. Load Details
    const loadDetails = useCallback(async () => {
        if (!recordId) return;
        setPageLoading(true);
        try {
            const data = await salaryStructureApi.getById(recordId);
            setDetails(data);

            // If company is available, fetch lookup names for allowances & deductions
            const companyId = data?.company_details?.id || data?.company;
            if (companyId) {
                try {
                    const [allowRes, deductRes, peerRes] = await Promise.all([
                        salaryStructureApi.getUtils({ company_id: companyId, allowance_type: 'true' }),
                        salaryStructureApi.getUtils({ company_id: companyId, deduction_type: 'true' }),
                        salaryStructureApi.get({ company_id: companyId, page_size: 50 }).catch(() => null),
                    ]);

                    const allowances =
                        allowRes?.allowance_type?.results ||
                        allowRes?.allowance_types?.results ||
                        [];
                    const deductions =
                        deductRes?.deduction_type?.results ||
                        deductRes?.deduction_types?.results ||
                        deductRes?.allowance_type?.results ||
                        [];

                    setComponentLookup({ allowances, deductions });

                    const peers = peerRes?.results || peerRes?.data?.results || [];
                    setPeerStructures(peers);
                } catch (e) {
                    console.warn('Failed to load lookup components:', e);
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to load salary structure details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [recordId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // 4. Update Handler
    const handleUpdate = async (payload) => {
        if (!recordId) return;
        setSubmitting(true);
        try {
            await salaryStructureApi.update(recordId, payload);
            showToast('Salary structure updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // 5. Clone Handler
    const handleConfirmClone = async (struct, clonePayload) => {
        setSubmitting(true);
        try {
            const res = await salaryStructureApi.clone(struct.id, clonePayload);
            showToast(`Salary structure cloned successfully.`, 'success');
            cloneModal.hide();
            const newId = res?.id || res?.data?.id || res?.pk;
            if (newId) {
                router.push(`/salary/salary-structures/${newId}`);
            } else {
                router.push('/salary/salary-structures');
            }
        } catch (err) {
            showToast(err.message || 'Failed to clone salary structure.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Salary"
                title="Salary Structure Details"
                message="Loading salary structure details..."
            />
        );
    }

    const isHourly = details?.salary_type === 'HOURLY';
    const rateOrSalary = isHourly ? details?.hourly_rate : details?.base_salary;
    const numAmount = Number(rateOrSalary);
    const formattedAmount =
        rateOrSalary !== null && rateOrSalary !== undefined && !isNaN(numAmount)
            ? `${formatCurrency(numAmount)}${isHourly ? ' / hr' : ' / month'}`
            : rateOrSalary || '—';

    // Resolve resolved allowances list for display
    const resolvedAllowances = Array.isArray(details?.allowances)
        ? details.allowances.map((item) => {
              if (typeof item === 'object' && item !== null) return item;
              const found = componentLookup.allowances.find((a) => String(a.id) === String(item));
              return found || { id: item, allowance_name: `Allowance #${item}` };
          })
        : [];

    // Resolve resolved deductions list for display
    const resolvedDeductions = Array.isArray(details?.deductions)
        ? details.deductions.map((item) => {
              if (typeof item === 'object' && item !== null) return item;
              const found = componentLookup.deductions.find((d) => String(d.id) === String(item));
              return found || { id: item, allowance_name: `Deduction #${item}`, deduction_name: `Deduction #${item}` };
          })
        : [];

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <PageTitle title="Salary Structure Details" />

            {/* Standard Details Page Header with History-aware back, Actions dropdown (Edit, Delete, Clone, Audit History) */}
            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.structure_name,
                }}
                title={details?.structure_name || 'Salary Structure'}
                subTitle={`Grade: ${
                    details?.salary_grade_details?.grade_name || '—'
                } • Company: ${details?.company_details?.name || '—'}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={salaryStructureApi}
                modelName="Salary Structure"
                setIsEditing={editModal.show}
                fallbackUrl="/salary/salary-structures"
                onDeleteSuccess={() => {
                    router.push('/salary/salary-structures');
                }}
                historyFetchData={() => salaryStructureApi.getHistory(recordId)}
                extraActions={[
                    {
                        key: 'validate',
                        label: 'Validate Structure',
                        icon: 'solar:shield-check-broken',
                        variant: 'outline-info',
                        onClick: () => validateModal.show(),
                    },
                    {
                        key: 'compare',
                        label: 'Compare Structure',
                        icon: 'solar:scale-broken',
                        variant: 'outline-primary',
                        onClick: () => compareModal.show(),
                    },
                    {
                        key: 'breakdown',
                        label: 'Salary Breakdown',
                        icon: 'solar:calculator-minimalistic-broken',
                        variant: 'outline-secondary',
                        onClick: () => breakdownModal.show(),
                    },
                    {
                        key: 'clone',
                        label: 'Clone Structure',
                        icon: 'solar:copy-broken',
                        variant: 'outline-secondary',
                        onClick: () => cloneModal.show(),
                    },
                ]}
            />

            <Row className="g-3">
                {/* 1. Specifications Card */}
                <Col xl={12}>
                    <DetailsCard
                        title="Structure Specifications"
                        titleIcon="solar:bill-list-broken"
                    >
                        <DetailsField
                            label="Structure Name"
                            value={details?.structure_name}
                        />

                        <DetailsField label="Company">
                            {details?.company_details ? (
                                <span>
                                    {details.company_details.name}{' '}
                                    {details.company_details.short_name && (
                                        <span className="badge bg-light text-dark border ms-1 font-monospace">
                                            {details.company_details.short_name}
                                        </span>
                                    )}
                                </span>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField label="Salary Grade">
                            {details?.salary_grade_details ? (
                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                    <span className="fw-semibold text-dark">
                                        {details.salary_grade_details.grade_name}
                                    </span>
                                    {details.salary_grade_details.grade_code && (
                                        <span className="badge bg-light text-dark border font-monospace fs-11 px-2 py-1">
                                            {details.salary_grade_details.grade_code}
                                        </span>
                                    )}
                                    {(details.salary_grade_details.min_salary !== undefined ||
                                        details.salary_grade_details.max_salary !== undefined) && (
                                        <span className="text-muted fs-12">
                                            (Range: {formatCurrency(details.salary_grade_details.min_salary)} –{' '}
                                            {formatCurrency(details.salary_grade_details.max_salary)})
                                        </span>
                                    )}
                                </div>
                            ) : (
                                '—'
                            )}
                        </DetailsField>

                        <DetailsField label="Salary Type">
                            <span
                                className={`badge ${
                                    isHourly
                                        ? 'bg-warning-subtle text-warning border border-warning-subtle'
                                        : 'bg-primary-subtle text-primary border border-primary-subtle'
                                } px-2 py-1 fs-12`}
                            >
                                {isHourly ? 'Hourly Rate' : 'Base Salary (Monthly)'}
                            </span>
                        </DetailsField>

                        <DetailsField label="Compensation Amount">
                            <span className="fs-15 fw-bold text-dark font-monospace">
                                {formattedAmount}
                            </span>
                        </DetailsField>

                        <DetailsField label="Assigned Employees">
                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2 py-1 fs-12">
                                <IconifyIcon
                                    icon="solar:users-group-two-rounded-broken"
                                    className="me-1 fs-14"
                                />
                                {details?.employees_count ?? 0} Employee
                                {details?.employees_count !== 1 ? 's' : ''}
                            </span>
                        </DetailsField>

                        <DetailsField label="Record Status">
                            <StatusBadge status={details?.is_active ? 'ACTIVE' : 'INACTIVE'} />
                        </DetailsField>

                        <DetailsField
                            label="Description"
                            value={details?.description || '—'}
                        />

                        <DetailsField
                            label="Created At"
                            value={formatDateText(details?.created_at)}
                        />

                        <DetailsField
                            label="Last Updated"
                            value={formatDateText(details?.updated_at)}
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Components Card: Allowances and Deductions Breakdown */}
                <Col xl={12}>
                    <Card className="border shadow-none mb-3">
                        <div className="card-header bg-transparent py-2 border-bottom d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:wallet-money-broken" className="fs-18 text-primary" />
                            <h5 className="fs-14 fw-semibold mb-0 text-dark">
                                Components & Structure Adjustments
                            </h5>
                        </div>
                        <CardBody className="p-3">
                            <Row className="g-3">
                                {/* Allowances List */}
                                <Col md={6}>
                                    <div className="p-3 border rounded bg-light-subtle h-100">
                                        <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                                            <span className="fw-semibold text-dark fs-13 d-flex align-items-center gap-2">
                                                <IconifyIcon
                                                    icon="solar:add-circle-broken"
                                                    className="text-success fs-16"
                                                />
                                                Configured Allowances
                                            </span>
                                            <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-25 fs-11">
                                                {resolvedAllowances.length}
                                            </Badge>
                                        </div>

                                        {resolvedAllowances.length > 0 ? (
                                            <div className="d-flex flex-column gap-2">
                                                {resolvedAllowances.map((item, idx) => (
                                                    <div
                                                        key={item.id || idx}
                                                        className="d-flex align-items-center justify-content-between p-2 bg-white rounded border"
                                                    >
                                                        <span className="fw-medium text-dark fs-13">
                                                            {item.allowance_name || item.name || `Allowance #${item.id}`}
                                                        </span>
                                                        {item.allowance_code && (
                                                            <span className="badge bg-light text-dark border font-monospace fs-11 px-2 py-1">
                                                                {item.allowance_code}
                                                            </span>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-4 text-muted fs-12">
                                                <IconifyIcon
                                                    icon="solar:wallet-broken"
                                                    className="fs-28 mb-1 opacity-50 d-block mx-auto"
                                                />
                                                No allowances assigned to this structure.
                                            </div>
                                        )}
                                    </div>
                                </Col>

                                {/* Deductions List */}
                                <Col md={6}>
                                    <div className="p-3 border rounded bg-light-subtle h-100">
                                        <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2">
                                            <span className="fw-semibold text-dark fs-13 d-flex align-items-center gap-2">
                                                <IconifyIcon
                                                    icon="solar:minus-circle-broken"
                                                    className="text-warning fs-16"
                                                />
                                                Configured Deductions
                                            </span>
                                            <Badge bg="warning" className="bg-opacity-10 text-warning border border-warning border-opacity-25 fs-11">
                                                {resolvedDeductions.length}
                                            </Badge>
                                        </div>

                                        {resolvedDeductions.length > 0 ? (
                                            <div className="d-flex flex-column gap-2">
                                                {resolvedDeductions.map((item, idx) => (
                                                    <div
                                                        key={item.id || idx}
                                                        className="d-flex align-items-center justify-content-between p-2 bg-white rounded border"
                                                    >
                                                        <span className="fw-medium text-dark fs-13">
                                                            {item.deduction_name || item.allowance_name || item.name || `Deduction #${item.id}`}
                                                        </span>
                                                        {(item.deduction_code || item.allowance_code) && (
                                                            <span className="badge bg-light text-dark border font-monospace fs-11 px-2 py-1">
                                                                {item.deduction_code || item.allowance_code}
                                                            </span>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center py-4 text-muted fs-12">
                                                <IconifyIcon
                                                    icon="solar:hand-money-broken"
                                                    className="fs-28 mb-1 opacity-50 d-block mx-auto"
                                                />
                                                No deductions assigned to this structure.
                                            </div>
                                        )}
                                    </div>
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {/* Edit Salary Structure Modal Dialog */}
            <EditSalaryStructureModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />

            {/* Clone Salary Structure Modal Dialog */}
            <CloneSalaryStructureModal
                show={cloneModal.open}
                onHide={cloneModal.hide}
                onConfirm={handleConfirmClone}
                record={details}
                submitting={submitting}
            />

            {/* Salary Breakdown & Simulation Modal Dialog */}
            <SalaryBreakdownModal
                show={breakdownModal.open}
                onHide={breakdownModal.hide}
                structureId={recordId}
                initialStructure={details}
            />

            {/* Salary Structure Validation Modal Dialog */}
            <ValidateSalaryStructureModal
                show={validateModal.open}
                onHide={validateModal.hide}
                structureId={recordId}
                structureName={details?.structure_name}
            />

            {/* Salary Structures Comparison Modal Dialog */}
            <CompareSalaryStructuresModal
                show={compareModal.open}
                onHide={compareModal.hide}
                availableStructures={
                    peerStructures.length > 0
                        ? peerStructures
                        : details
                        ? [details]
                        : []
                }
                initialSelectedIds={
                    peerStructures.length > 1
                        ? [
                              Number(recordId),
                              peerStructures.find((s) => String(s.id) !== String(recordId))?.id,
                          ].filter(Boolean)
                        : [Number(recordId)]
                }
                prefillBaseSalary={details?.base_salary}
            />
        </PageAccessGuard>
    );
}
