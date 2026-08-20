'use client';

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { Row, Col, Table, Form, Spinner, Dropdown } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { payrollRunApi } from '../utils/payrollRunApi';
import { showToast } from '@/utils/toast';
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import PayrollVouchersCard from '@/components/accounting/PayrollVouchersCard';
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
import { CalculateModal } from '../modals/CalculateModal';
import { MarkPaidModal } from '../modals/MarkPaidModal';
import { EditPayrollRunModal } from '../modals/EditPayrollRunModal';
import { ExportPayrollDataModal } from '../modals/ExportPayrollDataModal';
import { useDetailsTableConfig } from '../hooks/useDetailsTableConfig';
import { useLayoutContext } from '@/context/useLayoutContext';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const PayrollRunDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const requestId = params?.id;
    const companyId = searchParams.get('company') || searchParams.get('company_id') || '';

    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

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
        'export',
        'excel_export',
        'export-system-generated',
    ]);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [isRecalculate, setIsRecalculate] = useState(false);
    const [calculationWarnings, setCalculationWarnings] = useState([]);

    const [finalizeLoading, setFinalizeLoading] = useState(false);
    const [markPaidLoading, setMarkPaidLoading] = useState(false);
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [rebateSearch, setRebateSearch] = useState('');
    const [loanSearch, setLoanSearch] = useState('');
    const [locationSearchQuery, setLocationSearchQuery] = useState('');

    const calculateModal = useModal();
    const markPaidModal = useModal();
    const editModal = useModal();
    const exportModal = useModal();
    const locationsModal = useModal();
    const [exportFormat, setExportFormat] = useState('pdf');
    const [editLoading, setEditLoading] = useState(false);
    const [vouchers, setVouchers] = useState(null);
    const [vouchersLoading, setVouchersLoading] = useState(false);
    const { triggerConfirm, confirmModalProps } = useActionConfirm();

    const isCalculating = details?.status?.toUpperCase() === 'PROCESSING';

    const skipLoansList = details?.skip_loan_for_employees || details?.skip_loans_for_employees || [];

    const { rebateColumns, loanColumns } = useDetailsTableConfig();

    const locationsList = useMemo(() => {
        if (Array.isArray(details?.locations)) {
            return details.locations.map(l => l.name || l.location_name).filter(Boolean);
        }
        if (typeof details?.location_names === 'string') {
            return details.location_names.split(',').map(s => s.trim()).filter(Boolean);
        }
        return [];
    }, [details]);

    const filteredLocationsInModal = useMemo(() => {
        const query = locationSearchQuery.trim().toLowerCase();
        if (!query) return locationsList;
        return locationsList.filter(loc => loc.toLowerCase().includes(query));
    }, [locationsList, locationSearchQuery]);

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

    // Every ledger voucher this run produced — the accrual, plus one per payment batch.
    const loadVouchers = useCallback(async () => {
        if (!requestId) return;
        setVouchersLoading(true);
        try {
            setVouchers(await payrollRunApi.getErpVouchers(requestId));
        } catch {
            // The run's own detail must still render when the ledger is unreachable; the
            // card just does not appear, and disbursing reports the real error when used.
            setVouchers(null);
        } finally {
            setVouchersLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        loadDetails();
        loadVouchers();
    }, [loadDetails, loadVouchers]);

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

    const fallbackUrl = `/payroll/payroll-run-management?company_id=${companyId}`;

    const handleDeleteSuccess = () => {
        showToast('Payroll run deleted successfully.', 'success');
        router.push(fallbackUrl);
    };

    const handleEditSubmit = async (data) => {
        setEditLoading(true);
        try {
            await payrollRunApi.update(requestId, data);
            showToast('Payroll run updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update payroll run.', 'danger');
        } finally {
            setEditLoading(false);
        }
    };

    const handleRunCalculation = async (config) => {
        setActionLoading(true);
        try {
            const payload = {
                ...config,
                employee_ids: details?.employee_ids || [],
                apply_rebate_for_employees: config.apply_rebate_for_employees || [],
                skip_loan_for_employees: config.skip_loans_for_employees || [],
                skip_loans_for_employees: config.skip_loans_for_employees || [],
            };
            const res = await payrollRunApi.calculate(requestId, payload);

            // Employees can be skipped (not employed during the pay period, or
            // no salary structure covering it). Surface that instead of
            // navigating away from it.
            const skipped = res?.calculation_errors || res?.errors || [];
            if (skipped.length > 0) {
                setCalculationWarnings(skipped);
                showToast(
                    `${isRecalculate ? 'Recalculation' : 'Calculation'} completed, but ${skipped.length} employee(s) were skipped.`,
                    'warning'
                );
                calculateModal.hide();
                return;
            }

            setCalculationWarnings([]);
            showToast(`${isRecalculate ? 'Recalculation' : 'Calculation'} initiated successfully.`, 'success');
            calculateModal.hide();
            router.push(`/payroll/payroll-run-management/${requestId}/records?company_id=${companyId}`);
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

    const handleSubmitMarkPaid = (selectedIds) => {
        if (selectedIds.length === 0) {
            showToast('Please select at least one employee to disburse.', 'warning');
            return;
        }

        // Hide parent modal
        markPaidModal.hide();

        triggerConfirm({
            actionName: 'Disburse Payroll',
            variant: 'success',
            message: `You are about to disburse payments for ${selectedIds.length} employee(s). This action will process their net wages and cannot be undone. Are you sure you want to proceed?`,
            onConfirm: async () => {
                setMarkPaidLoading(true);
                try {
                    await payrollRunApi.markPaid(requestId, { employee_ids: selectedIds });
                    showToast('Payroll run disbursed successfully.', 'success');
                    // Reload both: disbursing posts a voucher, and the run is not marked
                    // paid unless it did, so the two always change together.
                    await Promise.all([loadDetails(), loadVouchers()]);
                } catch (err) {
                    showToast(err.message || 'Failed to disburse payroll run.', 'danger');
                    // Reshow parent modal on failure so user does not lose selection
                    markPaidModal.show();
                } finally {
                    setMarkPaidLoading(false);
                }
            }
        });
    };

    const extraActions = (
        <div className="d-flex flex-wrap gap-2">
            {details?.can_view_payroll_records && (
                <AppButton
                    variant="soft-secondary"
                    size="sm"
                    onClick={() => router.push(`/payroll/payroll-run-management/${requestId}/records?company_id=${companyId}`)}
                    icon="solar:database-broken"
                    disabled={isCalculating || actionLoading}
                    loadOnClick={true}
                >
                    Payroll Record
                </AppButton>
            )}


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
                    Disburse All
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
    const totalPaidAmount = isCalculating ? 0 : (parseFloat(details?.total_paid?.total_paid_amount) || 0);
    const totalPaidCount = isCalculating ? 0 : (details?.total_paid?.total_paid_count || 0);
    const totalUnpaidAmount = isCalculating ? 0 : (parseFloat(details?.total_unpaid?.total_unpaid_amount) || 0);
    const totalUnpaidCount = isCalculating ? 0 : (details?.total_unpaid?.total_unpaid_count || 0);
    const hasChartData = !isCalculating && (grossPay > 0 || netPay > 0 || deductions > 0);

    const chartSeries = hasChartData ? [netPay, deductions] : [1];
    const chartColors = hasChartData ? ['#3b82f6', '#f43f5e'] : [isDark ? '#334155' : '#e2e8f0'];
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
            colors: [isDark ? 'var(--bs-card-bg)' : '#ffffff']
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
                            color: isDark ? '#94a3b8' : '#64748b',
                            offsetY: -8
                        },
                        value: {
                            show: hasChartData,
                            fontSize: '20px',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: isDark ? '#f8fafc' : '#1e293b',
                            fontWeight: 700,
                            offsetY: 6,
                            formatter: (val) => formatCompactCurrency(parseFloat(val) || 0)
                        },
                        total: {
                            show: true,
                            label: 'Gross Pay',
                            fontFamily: 'Outfit, Inter, sans-serif',
                            color: isDark ? '#94a3b8' : '#64748b',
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
                <style dangerouslySetInnerHTML={{
                    __html: `
                    .financial-summary-card {
                        transition: transform 0.3s ease, box-shadow 0.3s ease;
                    }
                    .financial-summary-card:hover {
                        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05) !important;
                    }
                    .financial-item {
                        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
                        border-left: 3px solid transparent !important;
                        border-bottom: 1px solid var(--bs-border-color) !important;
                        cursor: default;
                    }
                    .financial-item.unpaid {
                        border-bottom: none !important;
                    }
                    .financial-item:hover {
                        transform: translateX(4px);
                        background-color: rgba(0, 0, 0, 0.02) !important;
                    }
                    html[data-bs-theme='dark'] .financial-item:hover {
                        background-color: rgba(255, 255, 255, 0.03) !important;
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
                    .financial-item.paid:hover {
                        border-left-color: var(--bs-success) !important;
                    }
                    .financial-item.unpaid:hover {
                        border-left-color: var(--bs-warning) !important;
                    }
                    /* Value colors contrast in dark mode */
                    html[data-bs-theme='dark'] .financial-item.net .text-primary {
                        color: #60a5fa !important;
                    }
                    html[data-bs-theme='dark'] .financial-item.deductions .text-danger {
                        color: #f87171 !important;
                    }
                    html[data-bs-theme='dark'] .financial-item.paid .text-success {
                        color: #34d399 !important;
                    }
                    html[data-bs-theme='dark'] .financial-item.unpaid .text-warning {
                        color: #fbbf24 !important;
                    }
                `
                }} />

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
                    can={{
                        ...can,
                        export: can?.export && !!details?.can_view_payroll_records,
                        excel_export: can?.excel_export && !!details?.can_view_payroll_records,
                    }}
                    api={payrollRunApi}
                    modelName="Payroll Run"
                    fallbackUrl={fallbackUrl}
                    onDeleteSuccess={handleDeleteSuccess}
                    historyFetchData={() => payrollRunApi.getHistory(requestId)}
                    historyModelName={`Payroll Run #${details?.id}`}
                    extraActions={extraActions}
                    subTitle={details ? `Company: ${details.company_name} | Pay Period: ${details.pay_period_name}` : ''}
                    setIsEditing={editModal.show}
                    onExportPdf={() => {
                        setExportFormat('pdf');
                        exportModal.show();
                    }}
                    onExportExcel={() => {
                        setExportFormat('excel');
                        exportModal.show();
                    }}
                />

                {calculationWarnings.length > 0 && (
                    <div className="alert alert-warning d-flex align-items-start gap-2 mb-3" role="alert">
                        <IconifyIcon icon="mdi:alert-outline" className="fs-4 flex-shrink-0" />
                        <div className="flex-grow-1">
                            <div className="fw-semibold mb-1">
                                {calculationWarnings.length} employee(s) were skipped during calculation
                            </div>
                            <ul className="mb-2 ps-3 small">
                                {calculationWarnings.map((warning, index) => (
                                    <li key={index}>{warning}</li>
                                ))}
                            </ul>
                            <AppButton
                                size="sm"
                                variant="outline-secondary"
                                onClick={() => setCalculationWarnings([])}
                            >
                                Dismiss
                            </AppButton>
                        </div>
                    </div>
                )}

                <Row className="g-3">
                    <Col lg={details?.can_view_payroll_records ? 8 : 12} md={12} className="d-flex flex-column gap-3">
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
                                xl={3} lg={4} md={6} sm={12}
                            >
                                <div className="text-dark fs-13 fw-semibold d-flex align-items-center flex-wrap gap-1">
                                    {locationsList.length === 0 ? (
                                        <span>—</span>
                                    ) : locationsList.length <= 2 ? (
                                        <span>{locationsList.join(', ')}</span>
                                    ) : (
                                        <>
                                            <span>{locationsList.slice(0, 2).join(', ')}</span>
                                            <span
                                                className="badge bg-light text-primary border border-primary border-opacity-25 cursor-pointer ms-1 px-2 py-1 align-middle transition-all"
                                                onClick={locationsModal.show}
                                                style={{ fontSize: '11px', cursor: 'pointer', transition: 'all 0.2s' }}
                                                title="View all locations"
                                            >
                                                +{locationsList.length - 2} more
                                            </span>
                                        </>
                                    )}
                                </div>
                            </DetailsField>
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

                            <Col xs={12}>
                                <hr className="my-2" />
                                <div className="d-flex justify-content-end">
                                    <SignatoryApprovalButton
                                        signatory_details={details?.signatory_details || {}}
                                        signatory_history={details?.signatory_history || {}}
                                        objectId={details?.id}
                                        modelName="Payroll Run"
                                        status={details?.status}
                                        uiPermissions={can}
                                        onActionSuccess={loadDetails}
                                        isHrm={true}
                                    />
                                </div>
                            </Col>
                        </DetailsCard>

                        {details?.created_by_info && Object.keys(details.created_by_info).length > 0 && (
                            <DetailsCard title="Creator Information">
                                <DetailsField
                                    label="Name"
                                    value={details.created_by_info.employee_full_name}
                                    xl={3} lg={4} md={6} sm={12}
                                />
                                <DetailsField
                                    label="Employee ID"
                                    value={details.created_by_info.employee_id}
                                    fontMonospace
                                    xl={3} lg={4} md={6} sm={12}
                                />
                                <DetailsField
                                    label="Designation"
                                    value={details.created_by_info.employee_designation}
                                    xl={3} lg={4} md={6} sm={12}
                                />
                                <DetailsField
                                    label="Department"
                                    value={details.created_by_info.employee_department}
                                    xl={3} lg={4} md={6} sm={12}
                                />
                            </DetailsCard>
                        )}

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

                    {/* Right Column: Financial Summary */}
                    {details?.can_view_payroll_records && (
                        <Col lg={4} md={12} className="d-flex flex-column gap-3">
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
                                        <div className="d-flex align-items-center justify-content-between p-2 rounded-2 financial-item gross">
                                            <div className="d-flex align-items-center">
                                                <div className="bg-success-subtle text-success rounded-circle p-1 me-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                                    <IconifyIcon icon="solar:banknote-broken" className="fs-16" />
                                                </div>
                                                <span className="text-muted fs-13">Total Gross Pay</span>
                                            </div>
                                            <span className="fw-bold font-monospace text-body fs-14">
                                                {formatCurrency(details?.total_gross_pay)}
                                            </span>
                                        </div>

                                        {/* Net Pay */}
                                        <div className="d-flex align-items-center justify-content-between p-2 rounded-2 financial-item net">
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
                                                <span className="text-muted fs-13">Total Deduction</span>
                                            </div>
                                            <span className="fw-bold font-monospace text-danger fs-14">
                                                {formatCurrency(details?.total_deductions)}
                                            </span>
                                        </div>

                                        {/* Total Paid */}
                                        <div className="d-flex align-items-center justify-content-between p-2 rounded-2 financial-item paid">
                                            <div className="d-flex align-items-center">
                                                <div className="bg-success-subtle text-success rounded-circle p-1 me-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                                    <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                                                </div>
                                                <span className="text-muted fs-13">Total Paid ({totalPaidCount})</span>
                                            </div>
                                            <span className="fw-bold font-monospace text-success fs-14">
                                                {formatCurrency(totalPaidAmount)}
                                            </span>
                                        </div>

                                        {/* Total Unpaid */}
                                        <div className="d-flex align-items-center justify-content-between p-2 rounded-2 financial-item unpaid">
                                            <div className="d-flex align-items-center">
                                                <div className="bg-warning-subtle text-warning rounded-circle p-1 me-2 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                                                    <IconifyIcon icon="solar:clock-circle-broken" className="fs-16" />
                                                </div>
                                                <span className="text-muted fs-13">Total Unpaid ({totalUnpaidCount})</span>
                                            </div>
                                            <span className="fw-bold font-monospace text-warning fs-14">
                                                {formatCurrency(totalUnpaidAmount)}
                                            </span>
                                        </div>
                                    </div>
                                </Col>
                            </DetailsCard>
                        </Col>
                    )}
                </Row>

                {/* What this run put in the general ledger. The accrual posts in the
                    background on approval, so this is where a failure becomes visible. */}
                <Row className="g-3 mt-1">
                    <Col md={12}>
                        <PayrollVouchersCard
                            data={vouchers}
                            companyId={companyId}
                            loading={vouchersLoading}
                        />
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
                                    onRowClick={(row) => router.push(`/employees/${row.employee_id}`)}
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
                                    onRowClick={(row) => router.push(`/employees/${row.employee_id}`)}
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


                <ExportPayrollDataModal
                    show={exportModal.open}
                    onHide={exportModal.hide}
                    initialData={details}
                    exportFormat={exportFormat}
                    canSystemGenerated={can?.exportSystemGenerated}
                />

                <EditPayrollRunModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleEditSubmit}
                    initialData={details}
                    submitting={editLoading}
                />

                <AppModal
                    show={locationsModal.open}
                    onHide={() => {
                        locationsModal.hide();
                        setLocationSearchQuery('');
                    }}
                    title="Locations Covered"
                    showSubmit={false}
                    cancelLabel="Close"
                    size="md"
                >
                    <div className="d-flex flex-column gap-3">
                        {locationsList.length > 5 && (
                            <div className="mb-2">
                                <Form.Control
                                    type="text"
                                    placeholder="Search locations..."
                                    value={locationSearchQuery}
                                    onChange={(e) => setLocationSearchQuery(e.target.value)}
                                    className="bg-light border-0"
                                    style={{ borderRadius: '8px' }}
                                />
                            </div>
                        )}

                        <div
                            className="overflow-auto pe-1"
                            style={{ maxHeight: '350px', display: 'flex', flexDirection: 'column', gap: '8px' }}
                        >
                            {filteredLocationsInModal.length === 0 ? (
                                <div className="text-center text-muted py-4">No locations match your search.</div>
                            ) : (
                                filteredLocationsInModal.map((loc, idx) => (
                                    <div
                                        key={idx}
                                        className="d-flex align-items-center gap-2.5 p-2.5 rounded border border-light bg-light bg-opacity-50"
                                        style={{ transition: 'transform 0.2s, background-color 0.2s' }}
                                    >
                                        <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '28px', height: '28px', backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
                                            <IconifyIcon icon="solar:map-point-broken" width="16" />
                                        </div>
                                        <span className="fw-semibold text-dark fs-13">{loc}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </AppModal>

                <ActionConfirmModal
                    {...confirmModalProps}
                    onHide={() => {
                        confirmModalProps.onHide();
                        if (confirmModalProps.actionName === 'Disburse Payroll') {
                            markPaidModal.show();
                        }
                    }}
                />
            </>
        </PageAccessGuard>
    );
};

export default PayrollRunDetailsPage;
