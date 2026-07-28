'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { Row, Col, Table, Form, Spinner } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { payrollRunApi } from '../utils/payrollRunApi';
import { showToast } from '@/utils/toast';
import SignatoryCard from '@/components/signatory/SignatoryCard';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import AppButton from '@/components/ui/AppButton';
import AppModal from '@/components/ui/AppModal';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import StatusBadge from '@/components/ui/StatusBadge';
import useActionConfirm from '@/hooks/useActionConfirm';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import TableSearch from '@/components/table/TableSearch';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const CalculateModal = ({ show, onHide, onSubmit, initialData, submitting }) => {
    const [config, setConfig] = useState({
        include_overtime: true,
        include_bonuses: true,
        include_loans: true,
        include_advances: true,
        allowance_taxable: false,
        overtime_taxable: false,
        bonus_taxable: false,
        override_rebate_requirement: true,
        skip_loan_for_employee: false,
        skip_loans_for_employees: [],
    });

    const [loanEmployees, setLoanEmployees] = useState([]);
    const [loadingLoanEmployees, setLoadingLoanEmployees] = useState(false);

    useEffect(() => {
        if (show && initialData) {
            setConfig({
                include_overtime: initialData.include_overtime ?? true,
                include_bonuses: initialData.include_bonuses ?? true,
                include_loans: initialData.include_loans ?? true,
                include_advances: initialData.include_advances ?? true,
                allowance_taxable: initialData.allowance_taxable ?? false,
                overtime_taxable: initialData.overtime_taxable ?? false,
                bonus_taxable: initialData.bonus_taxable ?? false,
                override_rebate_requirement: initialData.override_rebate_requirement ?? true,
                skip_loan_for_employee: initialData.skip_loan_for_employee ?? false,
                skip_loans_for_employees: initialData.skip_loan_for_employees || initialData.skip_loan_for_employee_list || initialData.skip_loans_for_employees || [],
            });
        }
    }, [show, initialData]);

    useEffect(() => {
        if (config.skip_loan_for_employee && loanEmployees.length === 0) {
            setLoadingLoanEmployees(true);
            payrollRunApi.fetchEmployeesDueLoan()
                .then(data => {
                    const list = Object.entries(data || {}).map(([key, info]) => ({
                        id: info.emloyee_id || info.employee_id,
                        name: info.employee_full_name,
                        designation: info.employee_designation_name,
                        department: info.employee_department_name,
                    }));
                    setLoanEmployees(list);
                })
                .catch(err => {
                    console.error('Failed to load employees with loans', err);
                })
                .finally(() => {
                    setLoadingLoanEmployees(false);
                });
        }

        if (!config.skip_loan_for_employee) {
            setConfig(prev => ({ ...prev, skip_loans_for_employees: [] }));
        }
    }, [config.skip_loan_for_employee]);

    const handleChange = (field, checked) => {
        setConfig((prev) => ({ ...prev, [field]: checked }));
    };

    const handleFormSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        onSubmit(config);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Configure Payroll Calculation"
            onSubmit={handleFormSubmit}
            submitLabel="Run Calculation"
            submitting={submitting}
        >
            <Row className="g-3">
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_overtime"
                            checked={config.include_overtime}
                            onChange={(e) => handleChange('include_overtime', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_overtime" className="mb-0 fw-medium">Include Overtime</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_bonuses"
                            checked={config.include_bonuses}
                            onChange={(e) => handleChange('include_bonuses', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_bonuses" className="mb-0 fw-medium">Include Bonuses</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_loans"
                            checked={config.include_loans}
                            onChange={(e) => handleChange('include_loans', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_loans" className="mb-0 fw-medium">Include Loans</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_advances"
                            checked={config.include_advances}
                            onChange={(e) => handleChange('include_advances', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_advances" className="mb-0 fw-medium">Include Advances</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="allowance_taxable"
                            checked={config.allowance_taxable}
                            onChange={(e) => handleChange('allowance_taxable', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="allowance_taxable" className="mb-0 fw-medium">Allowance Taxable</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="overtime_taxable"
                            checked={config.overtime_taxable}
                            onChange={(e) => handleChange('overtime_taxable', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="overtime_taxable" className="mb-0 fw-medium">Overtime Taxable</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="bonus_taxable"
                            checked={config.bonus_taxable}
                            onChange={(e) => handleChange('bonus_taxable', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="bonus_taxable" className="mb-0 fw-medium">Bonus Taxable</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="override_rebate_requirement"
                            checked={config.override_rebate_requirement}
                            onChange={(e) => handleChange('override_rebate_requirement', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="override_rebate_requirement" className="mb-0 fw-medium">Override Rebate Req.</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={12}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="skip_loan_for_employee"
                            checked={config.skip_loan_for_employee}
                            onChange={(e) => handleChange('skip_loan_for_employee', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="skip_loan_for_employee" className="mb-0 fw-medium">Skip Loan for Employee</Form.Label>
                    </Form.Group>
                </Col>
                {config.skip_loan_for_employee && (
                    <Col md={12} className="mt-2">
                        <Form.Label className="fs-12 fw-semibold text-muted mb-1">
                            Select Employees to Skip Loan Deductions
                        </Form.Label>
                        {loadingLoanEmployees ? (
                            <div className="text-center py-2 fs-12 text-muted">
                                Loading employees with due loans...
                            </div>
                        ) : loanEmployees.length > 0 ? (
                            <div className="border rounded overflow-auto p-2 bg-light bg-opacity-25" style={{ maxHeight: '180px' }}>
                                {loanEmployees.map((emp) => {
                                    const isChecked = config.skip_loans_for_employees?.includes(emp.id) ?? false;
                                    return (
                                        <div key={emp.id} className="d-flex align-items-center py-1 px-2 border-bottom border-light fs-13">
                                            <Form.Check
                                                type="checkbox"
                                                id={`skip-loan-${emp.id}`}
                                                label={
                                                    <span className="ms-1">
                                                        <strong className="font-monospace text-dark">{emp.id}</strong> - {emp.name} <span className="text-muted fs-11">({emp.designation})</span>
                                                    </span>
                                                }
                                                checked={isChecked}
                                                disabled={submitting}
                                                onChange={(e) => {
                                                    const updatedList = e.target.checked
                                                        ? [...(config.skip_loans_for_employees || []), emp.id]
                                                        : (config.skip_loans_for_employees || []).filter(id => id !== emp.id);
                                                    setConfig(prev => ({
                                                        ...prev,
                                                        skip_loans_for_employees: updatedList
                                                    }));
                                                }}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-2 fs-12 text-muted border rounded bg-light bg-opacity-10">
                                No employees found with due/active loans.
                            </div>
                        )}
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};

const MarkPaidModal = ({ show, onHide, onSubmit, employees, submitting }) => {
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (show && employees) {
            const initialSelected = new Set(
                employees.filter(emp => !emp.is_paid).map(emp => emp.id)
            );
            setSelectedIds(initialSelected);
            setSearchTerm('');
        }
    }, [show, employees]);

    const filtered = (employees || []).filter(emp =>
        emp.employee_full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const allFilteredAreSelected = filtered.length > 0 && filtered.every(emp => selectedIds.has(emp.id));

    const handleCheckboxChange = (id) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const handleToggleAll = (checked) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            filtered.forEach(emp => {
                if (checked) {
                    next.add(emp.id);
                } else {
                    next.delete(emp.id);
                }
            });
            return next;
        });
    };

    const handleFormSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        onSubmit(Array.from(selectedIds));
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Mark Payroll as Paid"
            onSubmit={handleFormSubmit}
            submitLabel="Mark as Paid"
            submitVariant="info"
            submitting={submitting}
        >
            <p className="text-muted fs-13 mb-3">
                Select the employees whom you want to disburse payments for. By default, all unpaid employees are selected.
            </p>

            <Form.Group className="mb-2">
                <Form.Control
                    type="text"
                    placeholder="Search employees..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    size="sm"
                />
            </Form.Group>

            <div className="d-flex align-items-center justify-content-between mb-2 px-2 py-1.5 bg-light rounded fs-12 fw-semibold">
                <Form.Check
                    type="checkbox"
                    id="select-all-disburse"
                    label="Select All"
                    checked={allFilteredAreSelected}
                    onChange={(e) => handleToggleAll(e.target.checked)}
                />
                <span className="text-muted">
                    {selectedIds.size} / {(employees || []).length} Selected
                </span>
            </div>

            <div className="border rounded overflow-auto p-2 bg-white" style={{ maxHeight: '250px' }}>
                {filtered.length > 0 ? (
                    filtered.map((emp) => (
                        <div key={emp.id} className="d-flex align-items-center justify-content-between py-2 px-2 border-bottom border-light fs-13">
                            <Form.Check
                                type="checkbox"
                                id={`emp-disburse-${emp.id}`}
                                label={
                                    <span className="ms-1">
                                        <strong className="font-monospace text-dark">{emp.id}</strong> - {emp.employee_full_name}
                                    </span>
                                }
                                checked={selectedIds.has(emp.id)}
                                onChange={() => handleCheckboxChange(emp.id)}
                                disabled={emp.is_paid}
                            />
                            {emp.is_paid && <span className="badge bg-success-subtle text-success fs-10">Paid</span>}
                        </div>
                    ))
                ) : (
                    <div className="text-center text-muted fs-12 py-3">No employees found.</div>
                )}
            </div>
        </AppModal>
    );
};

const PayrollRunDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requestId = params?.id;
    const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

    const FEATURE_NAME = 'payroll-run-management';
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'create',
        'update',
        'delete',
        'audit-view',
        'audit-view-model',
        'approve',
        'reject',
    ]);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [isRecalculate, setIsRecalculate] = useState(false);

    const [finalizeLoading, setFinalizeLoading] = useState(false);
    const [markPaidLoading, setMarkPaidLoading] = useState(false);
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [rebateSearch, setRebateSearch] = useState('');
    const [loanSearch, setLoanSearch] = useState('');

    const calculateModal = useModal();
    const markPaidModal = useModal();
    const { triggerConfirm, confirmModalProps } = useActionConfirm();

    const isCalculating = details?.status?.toUpperCase() === 'PROCESSING';

    const skipLoansList = details?.skip_loan_for_employees || details?.skip_loans_for_employees || [];

    const rebateColumns = useMemo(() => [
        {
            key: 'employee_id',
            label: 'Employee ID',
            render: (val) => <span className="fw-medium font-monospace text-dark">{val}</span>
        },
        {
            key: 'name',
            label: 'Name',
            render: (val) => <span>{val || '—'}</span>
        }
    ], []);

    const loanColumns = useMemo(() => [
        {
            key: 'employee_id',
            label: 'Employee ID',
            render: (val) => <span className="fw-medium font-monospace text-dark">{val}</span>
        },
        {
            key: 'name',
            label: 'Name',
            render: (val) => <span>{val || '—'}</span>
        }
    ], []);

    const filteredRebateEmployees = useMemo(() => {
        const query = rebateSearch.trim().toLowerCase();
        const list = details?.apply_rebate_for_employees || [];
        if (!query) return list;
        return list.filter(emp =>
            (emp.employee_id && emp.employee_id.toLowerCase().includes(query)) ||
            (emp.name && emp.name.toLowerCase().includes(query))
        );
    }, [details?.apply_rebate_for_employees, rebateSearch]);

    const filteredSkipLoanEmployees = useMemo(() => {
        const query = loanSearch.trim().toLowerCase();
        if (!query) return skipLoansList;
        return skipLoansList.filter(emp =>
            (emp.employee_id && emp.employee_id.toLowerCase().includes(query)) ||
            (emp.name && emp.name.toLowerCase().includes(query))
        );
    }, [skipLoansList, loanSearch]);

    const loadDetails = useCallback(async (silent = false) => {
        if (!requestId) return;
        if (!silent) setPageLoading(true);
        try {
            const data = await payrollRunApi.getDetail(requestId);
            setDetails(data);
        } catch (err) {
            if (!silent) {
                showToast(err.message || 'Failed to load payroll run details.', 'danger');
            }
        } finally {
            if (!silent) setPageLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    useEffect(() => {
        let intervalId;
        if (details?.status?.toUpperCase() === 'PROCESSING') {
            intervalId = setInterval(() => {
                loadDetails(true);
            }, 3000);
        }
        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [details?.status, loadDetails]);

    const fallbackUrl = `/payroll/payroll-run-management-updated?company_id=${companyId}`;

    const handleDeleteSuccess = () => {
        showToast('Payroll run deleted successfully.', 'success');
        router.push(fallbackUrl);
    };

    const handleRunCalculation = async (config) => {
        setActionLoading(true);
        try {
            const payload = {
                ...config,
                employee_ids: details?.employee_ids || [],
                apply_rebate_for_employees: details?.apply_rebate_for_employees || [],
                skip_loan_for_employees: config.skip_loans_for_employees || [],
                skip_loans_for_employees: config.skip_loans_for_employees || [],
            };
            await payrollRunApi.calculate(requestId, payload);
            showToast(`${isRecalculate ? 'Recalculation' : 'Calculation'} initiated successfully.`, 'success');
            calculateModal.hide();
            router.push(`/payroll/payroll-run-management-updated/${requestId}/records?company_id=${companyId}`);
        } catch (err) {
            showToast(err.message || 'Failed to run calculation.', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const handleFinalize = () => {
        triggerConfirm({
            actionName: 'Finalize',
            variant: 'success',
            message: 'Are you sure you want to finalize this payroll run? This action cannot be undone.',
            onConfirm: async () => {
                setFinalizeLoading(true);
                try {
                    await payrollRunApi.finalize(requestId);
                    showToast('Payroll run finalized successfully.', 'success');
                    await loadDetails();
                } catch (err) {
                    showToast(err.message || 'Failed to finalize payroll run.', 'danger');
                } finally {
                    setFinalizeLoading(false);
                }
            }
        });
    };

    const handleMarkPaid = async () => {
        setLoadingEmployees(true);
        try {
            const data = await payrollRunApi.fetchPayrollEmployees(requestId);
            const list = Object.entries(data || {}).map(([id, info]) => ({
                id,
                ...info
            }));
            setEmployeesList(list);
            markPaidModal.show();
        } catch (err) {
            showToast(err.message || 'Failed to fetch payroll employees.', 'danger');
        } finally {
            setLoadingEmployees(false);
        }
    };

    const handleSubmitMarkPaid = async (selectedIds) => {
        if (selectedIds.length === 0) {
            showToast('Please select at least one employee to disburse.', 'warning');
            return;
        }
        setMarkPaidLoading(true);
        try {
            await payrollRunApi.markPaid(requestId, { employee_ids: selectedIds });
            showToast('Payroll run marked as paid successfully.', 'success');
            markPaidModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to mark payroll run as paid.', 'danger');
        } finally {
            setMarkPaidLoading(false);
        }
    };

    const extraActions = (
        <div className="d-flex gap-2">
            <AppButton
                variant="soft-secondary"
                size="sm"
                onClick={() => router.push(`/payroll/payroll-run-management-updated/${requestId}/records?company_id=${companyId}`)}
                icon="solar:database-broken"
                disabled={isCalculating || actionLoading}
            >
                Fetch All
            </AppButton>

            {details?.can_calculate && (
                <AppButton
                    variant="soft-primary"
                    size="sm"
                    onClick={() => {
                        setIsRecalculate(false);
                        calculateModal.show();
                    }}
                    icon="solar:play-broken"
                    disabled={isCalculating || actionLoading}
                >
                    Calculate
                </AppButton>
            )}

            {details?.can_recalculate && (
                <AppButton
                    variant="soft-warning"
                    size="sm"
                    onClick={() => {
                        setIsRecalculate(true);
                        calculateModal.show();
                    }}
                    icon="solar:refresh-broken"
                    disabled={isCalculating || actionLoading}
                >
                    Recalculate
                </AppButton>
            )}

            {details?.can_finalize && (
                <AppButton
                    variant="soft-success"
                    size="sm"
                    onClick={handleFinalize}
                    icon="solar:check-circle-broken"
                    loading={finalizeLoading}
                    disabled={isCalculating || actionLoading}
                >
                    Finalize
                </AppButton>
            )}

            {details?.can_mark_as_paid && (
                <AppButton
                    variant="soft-info"
                    size="sm"
                    onClick={handleMarkPaid}
                    icon="solar:dollar-minimalistic-broken"
                    loading={markPaidLoading || loadingEmployees}
                    disabled={isCalculating || actionLoading || loadingEmployees}
                >
                    Mark as Paid
                </AppButton>
            )}
        </div>
    );

    if (permissionsLoading || pageLoading) {
        return <LoadingComponent />;
    }

    const netPay = isCalculating ? 0 : (parseFloat(details?.total_net_pay) || 0);
    const deductions = isCalculating ? 0 : (parseFloat(details?.total_deductions) || 0);
    const grossPay = isCalculating ? 0 : (parseFloat(details?.total_gross_pay) || 0);
    const hasChartData = !isCalculating && (grossPay > 0 || netPay > 0 || deductions > 0);

    const chartSeries = hasChartData ? [netPay, deductions] : [1];
    const chartColors = hasChartData ? ['#3b82f6', '#f43f5e'] : ['#e2e8f0'];
    const chartLabels = hasChartData ? ['Net Pay', 'Deductions'] : ['No Data'];

    const formatCompactCurrency = (value) => {
        const num = parseFloat(value) || 0;
        if (num === 0) return '৳0';
        if (num >= 10000000) {
            return `৳${(num / 10000000).toFixed(2)} Cr`;
        }
        if (num >= 100000) {
            return `৳${(num / 100000).toFixed(2)} L`;
        }
        if (num >= 1000) {
            return `৳${(num / 1000).toFixed(1)} K`;
        }
        return `৳${num.toFixed(2)}`;
    };

    const chartOptions = {
        chart: {
            type: 'donut',
            fontFamily: 'Outfit, Inter, sans-serif',
            toolbar: { show: false }
        },
        labels: chartLabels,
        colors: chartColors,
        stroke: {
            width: hasChartData ? 2 : 0,
            colors: ['#ffffff']
        },
        legend: {
            show: false
        },
        dataLabels: {
            enabled: false
        },
        plotOptions: {
            pie: {
                donut: {
                    size: '76%',
                    labels: {
                        show: true,
                        name: {
                            show: hasChartData,
                            fontSize: '12px',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: '#64748b',
                            offsetY: -8
                        },
                        value: {
                            show: hasChartData,
                            fontSize: '20px',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: '#1e293b',
                            fontWeight: 700,
                            offsetY: 6,
                            formatter: (val) => formatCompactCurrency(parseFloat(val) || 0)
                        },
                        total: {
                            show: true,
                            label: 'Gross Pay',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: '#64748b',
                            fontSize: '12px',
                            formatter: () => formatCompactCurrency(grossPay)
                        }
                    }
                }
            }
        },
        tooltip: {
            enabled: hasChartData,
            y: {
                formatter: (val) => formatCurrency(val)
            }
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <>
                <style dangerouslySetInnerHTML={{ __html: `
                    .financial-summary-card {
                        transition: transform 0.3s ease, box-shadow 0.3s ease;
                    }
                    .financial-summary-card:hover {
                        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05) !important;
                    }
                    .financial-item {
                        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                        border-left: 3px solid transparent;
                        cursor: default;
                    }
                    .financial-item:hover {
                        transform: translateX(4px);
                        background-color: rgba(0, 0, 0, 0.02) !important;
                    }
                    .financial-item.gross:hover {
                        border-left-color: var(--bs-success) !important;
                    }
                    .financial-item.net:hover {
                        border-left-color: var(--bs-primary) !important;
                    }
                    .financial-item.deductions:hover {
                        border-left-color: var(--bs-danger) !important;
                    }
                `}} />

                <PageTitle title="Payroll Run Details" />

                {isCalculating && (
                    <div className="alert alert-warning d-flex align-items-center gap-2.5 mb-3 py-2 px-3 border border-warning border-opacity-25 rounded shadow-sm animate__animated animate__pulse animate__infinite" role="alert">
                        <Spinner animation="border" size="sm" variant="warning" className="flex-shrink-0" />
                        <div className="fs-13 text-warning-emphasis">
                            <strong>Calculation in Progress:</strong> The payroll is currently being calculated. Action buttons are disabled and financial values are cleared.
                        </div>
                    </div>
                )}

                <DetailsPageHeader
                    record={{
                        ...details,
                        id: details?.id,
                    }}
                    title={details?.run_name || 'Payroll Run'}
                    can={can}
                    api={payrollRunApi}
                    modelName="Payroll Run"
                    fallbackUrl={fallbackUrl}
                    onDeleteSuccess={handleDeleteSuccess}
                    historyFetchData={() => payrollRunApi.getHistory(requestId)}
                    historyModelName={`Payroll Run #${details?.id}`}
                    canUpdate={false}
                    canDelete={can.delete && details?.can_delete}
                    extraActions={extraActions}
                    subTitle={details ? `Company: ${details.company_name} | Pay Period: ${details.pay_period_name}` : ''}
                />

                <Row className="g-3">
                    {/* Left Column: Specifications */}
                    <Col lg={8} md={12} className="d-flex flex-column gap-3">
                        <DetailsCard title="Payroll Run Information">
                            <DetailsField
                                label="Run Name"
                                value={details?.run_name}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Company"
                                value={details?.company_name}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Pay Period"
                                value={details?.pay_period_name}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Locations"
                                value={details?.location_names}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Total Employees"
                                value={details?.total_employees}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Status"
                                xl={3} lg={4} md={6} sm={12}
                            >
                                <StatusBadge value={details?.status} status_display={details?.status_display} />
                            </DetailsField>
                        </DetailsCard>

                        <DetailsCard title="Configuration Settings">
                            <DetailsField
                                label="Include Overtime"
                                value={details?.include_overtime ? 'Yes' : 'No'}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Include Bonuses"
                                value={details?.include_bonuses ? 'Yes' : 'No'}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Include Loans"
                                value={details?.include_loans ? 'Yes' : 'No'}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Include Advances"
                                value={details?.include_advances ? 'Yes' : 'No'}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Override Rebate Requirement"
                                value={details?.override_rebate_requirement ? 'Yes' : 'No'}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Skip Loan for Employee"
                                value={details?.skip_loan_for_employee ? 'Yes' : 'No'}
                                xl={3} lg={4} md={6} sm={12}
                            />
                        </DetailsCard>

                        <DetailsCard title="Calculation Timeline">
                            <DetailsField
                                label="Calculation Started"
                                value={formatDate(details?.calculation_started_at, '—')}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Calculation Completed"
                                value={formatDate(details?.calculation_completed_at, '—')}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Approved At"
                                value={formatDate(details?.approved_at, '—')}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Created At"
                                value={formatDate(details?.created_at, '—')}
                                xl={3} lg={4} md={6} sm={12}
                            />
                            <DetailsField
                                label="Updated At"
                                value={formatDate(details?.updated_at, '—')}
                                xl={3} lg={4} md={6} sm={12}
                            />
                        </DetailsCard>
                    </Col>

                    {/* Right Column: Signatories & Financial Summary */}
                    <Col lg={4} md={12} className="d-flex flex-column gap-3">
                        <SignatoryCard
                            signatory_details={details?.signatory_details || {}}
                            signatory_history={details?.signatory_history || {}}
                            objectId={details?.id}
                            modelName="Payroll Run"
                            status={details?.status}
                            uiPermissions={can}
                            onActionSuccess={loadDetails}
                            isHrm={true}
                        />

                        <DetailsCard title="Financial Summary" className="financial-summary-card">
                            <Col xs={12} className="d-flex justify-content-center align-items-center mb-3">
                                <div style={{ minHeight: '220px', width: '100%', maxWidth: '240px' }} className="d-flex justify-content-center align-items-center">
                                    <ReactApexChart
                                        key={hasChartData ? 'chart-has-data' : 'chart-no-data'}
                                        options={chartOptions}
                                        series={chartSeries}
                                        type="donut"
                                        width="100%"
                                        height={220}
                                    />
                                </div>
                            </Col>
                            <Col xs={12} className="d-flex flex-column justify-content-center">
                                <div className="d-flex flex-column gap-2 py-1">
                                    {/* Gross Pay */}
                                    <div className="d-flex align-items-center justify-content-between p-2 rounded-2 border-bottom border-light financial-item gross">
                                        <div className="d-flex align-items-center">
                                            <div className="bg-success-subtle text-success rounded-circle p-1 me-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                                <IconifyIcon icon="solar:banknote-broken" className="fs-16" />
                                            </div>
                                            <span className="text-muted fs-13">Total Gross Pay</span>
                                        </div>
                                        <span className="fw-bold font-monospace text-dark fs-14">
                                            {formatCurrency(details?.total_gross_pay)}
                                        </span>
                                    </div>

                                    {/* Net Pay */}
                                    <div className="d-flex align-items-center justify-content-between p-2 rounded-2 border-bottom border-light financial-item net">
                                        <div className="d-flex align-items-center">
                                            <div className="bg-primary-subtle text-primary rounded-circle p-1 me-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                                <IconifyIcon icon="solar:wallet-money-broken" className="fs-16" />
                                            </div>
                                            <span className="text-muted fs-13">Total Net Pay</span>
                                        </div>
                                        <span className="fw-bold font-monospace text-primary fs-14">
                                            {formatCurrency(details?.total_net_pay)}
                                        </span>
                                    </div>

                                    {/* Deductions */}
                                    <div className="d-flex align-items-center justify-content-between p-2 rounded-2 financial-item deductions">
                                        <div className="d-flex align-items-center">
                                            <div className="bg-danger-subtle text-danger rounded-circle p-1 me-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                                <IconifyIcon icon="solar:minus-circle-broken" className="fs-16" />
                                            </div>
                                            <span className="text-muted fs-13">Total Deductions</span>
                                        </div>
                                        <span className="fw-bold font-monospace text-danger fs-14">
                                            {formatCurrency(details?.total_deductions)}
                                        </span>
                                    </div>
                                </div>
                            </Col>
                        </DetailsCard>
                    </Col>
                </Row>

                <Row className="g-3 mt-1">
                    <Col md={6} sm={12}>
                        <DetailsCard title="Apply Rebate for Employees">
                            {details?.apply_rebate_for_employees?.length > 0 && (
                                <div className="mb-2">
                                    <TableSearch
                                        placeholder="Search by ID or name..."
                                        value={rebateSearch}
                                        onChange={setRebateSearch}
                                        width="100%"
                                        disabled={isCalculating}
                                    />
                                </div>
                            )}
                            <div className="w-100 overflow-auto" style={{ maxHeight: '300px' }}>
                                <TableView
                                    data={isCalculating ? [] : filteredRebateEmployees}
                                    columns={rebateColumns}
                                    showSerial={true}
                                    striped={true}
                                    bordered={true}
                                    emptyText={
                                        isCalculating
                                            ? 'Payroll is currently being calculated.'
                                            : details?.apply_rebate_for_employees?.length > 0
                                                ? 'No matching employees found.'
                                                : 'No employees selected for rebate.'
                                    }
                                />
                            </div>
                        </DetailsCard>
                    </Col>

                    <Col md={6} sm={12}>
                        <DetailsCard title="Skip Loans for Employees">
                            {skipLoansList.length > 0 && (
                                <div className="mb-2">
                                    <TableSearch
                                        placeholder="Search by ID or name..."
                                        value={loanSearch}
                                        onChange={setLoanSearch}
                                        width="100%"
                                        disabled={isCalculating}
                                    />
                                </div>
                            )}
                            <div className="w-100 overflow-auto" style={{ maxHeight: '300px' }}>
                                <TableView
                                    data={isCalculating ? [] : filteredSkipLoanEmployees}
                                    columns={loanColumns}
                                    showSerial={true}
                                    striped={true}
                                    bordered={true}
                                    emptyText={
                                        isCalculating
                                            ? 'Payroll is currently being calculated.'
                                            : skipLoansList.length > 0
                                                ? 'No matching employees found.'
                                                : 'No employees skipped for loans.'
                                    }
                                />
                            </div>
                        </DetailsCard>
                    </Col>
                </Row>

                <CalculateModal
                    show={calculateModal.open}
                    onHide={calculateModal.hide}
                    onSubmit={handleRunCalculation}
                    initialData={details}
                    submitting={actionLoading}
                />

                <MarkPaidModal
                    show={markPaidModal.open}
                    onHide={markPaidModal.hide}
                    onSubmit={handleSubmitMarkPaid}
                    employees={employeesList}
                    submitting={markPaidLoading}
                />

                <ActionConfirmModal {...confirmModalProps} />
            </>
        </PageAccessGuard>
    );
};

export default PayrollRunDetailsPage;
