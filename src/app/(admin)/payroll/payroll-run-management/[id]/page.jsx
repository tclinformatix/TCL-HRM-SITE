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
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import PayrollVouchersCard from '@/components/accounting/PayrollVouchersCard';
import BankAdvicesCard from '@/components/accounting/BankAdvicesCard';
import PayrollDocumentTrace from '@/components/accounting/PayrollDocumentTrace';
import AppButton from '@/components/ui/AppButton';
import AppModal from '@/components/ui/AppModal';
import { useModal } from '@/hooks/useModalView';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import StatusBadge from '@/components/ui/StatusBadge';
import KpiTile from '@/components/ui/KpiTile';
import useActionConfirm from '@/hooks/useActionConfirm';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import TableSearch from '@/components/table/TableSearch';
import { CalculateModal } from '../modals/CalculateModal';
import PayrollDisbursementModal from '../modals/PayrollDisbursementModal';
import GenerateBankAdviceModal from '../modals/GenerateBankAdviceModal';
import bankAdviceApi from '@/utils/bankAdviceApi';
import { payrollPaymentSources } from '@/utils/paymentSourceApi';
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
    const companyIdParam = searchParams.get('company') || searchParams.get('company_id') || '';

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
        'mark-as-pay',
    ]);

    const [details, setDetails] = useState(null);
    // The URL is the fast path, but a link without `?company=` used to leave every ERP picker
    // on the page disabled — the bank account and cheque book dropdowns in the disbursement
    // modal rendered empty and uneditable. The run itself knows its company.
    const companyId = companyIdParam || (details?.company ? String(details.company) : '');
    const [pageLoading, setPageLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [isRecalculate, setIsRecalculate] = useState(false);
    const [calculationWarnings, setCalculationWarnings] = useState([]);
    const [calculationNotices, setCalculationNotices] = useState([]);

    const [finalizeLoading, setFinalizeLoading] = useState(false);
    const [markPaidLoading, setMarkPaidLoading] = useState(false);
    const [employeesList, setEmployeesList] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    // The company's disbursement defaults. Null until read; the modal falls back to its own
    // sensible opening state, which is what a company with no settings row gets anyway.
    const [disbursementSettings, setDisbursementSettings] = useState(null);
    const [rebateSearch, setRebateSearch] = useState('');
    const [loanSearch, setLoanSearch] = useState('');
    const [locationSearchQuery, setLocationSearchQuery] = useState('');

    const calculateModal = useModal();
    const markPaidModal = useModal();
    const editModal = useModal();
    const exportModal = useModal();
    const locationsModal = useModal();
    const bankAdviceModal = useModal();
    const [exportFormat, setExportFormat] = useState('pdf');
    const [editLoading, setEditLoading] = useState(false);
    const [vouchers, setVouchers] = useState(null);
    const [vouchersLoading, setVouchersLoading] = useState(false);
    const [retryingVouchers, setRetryingVouchers] = useState(false);
    const [advices, setAdvices] = useState([]);
    const [advicesLoading, setAdvicesLoading] = useState(false);
    // ERP's answer to "can this company pay anyone". Null until read, and null again if the
    // read fails — which is deliberately different from "not ready".
    const [erpReadiness, setErpReadiness] = useState(null);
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

    // Re-attempt a voucher ERP refused. The refusal is nearly always something an admin can
    // fix — an unmapped GL account, an employee with no cost centre — but the automatic
    // retries are spent within about eighty minutes of approval, so by the time it is fixed
    // nothing is left to re-post it. Posting happens in a background task, so a success here
    // means "queued", not "posted": the card is reloaded to show whatever ERP answered.
    const handleRetryVouchers = useCallback(async () => {
        if (!requestId) return;
        setRetryingVouchers(true);
        try {
            const result = await payrollRunApi.retryErpVouchers(requestId);
            showToast(result?.message || 'Voucher posting queued.',
                      result?.queued?.length ? 'success' : 'warning');
            await loadVouchers();
        } catch (err) {
            showToast(err.message || 'Could not retry the voucher posting.', 'danger');
        } finally {
            setRetryingVouchers(false);
        }
    }, [requestId, loadVouchers]);

    /**
     * Can this company's payroll actually be paid — asked before the button is offered.
     *
     * Disbursing writes a second voucher with its own accounts: it credits the bank or cash
     * the money left, which the accrual never touches. A company can therefore be perfectly
     * able to accrue and have nothing to pay from, and until this was read the Disburse
     * button looked identical either way — the failure arrived after the batch had been
     * assembled and submitted, which is the worst moment to learn the account was never set.
     *
     * Read separately from the run's own detail because it is a property of the *company*,
     * not the run, and because it must never keep the page from rendering.
     */
    const loadErpReadiness = useCallback(async () => {
        if (!companyId) return;
        try {
            setErpReadiness(await payrollPaymentSources.configStatus(companyId));
        } catch {
            // Unknown, not "not ready" — see the gate below.
            setErpReadiness(null);
        }
    }, [companyId]);

    // The salary advice letters raised against this run. Separate from the vouchers
    // because they answer a different question — what the bank was told to do, rather
    // than what the ledger recorded — and one can exist without the other.
    const loadAdvices = useCallback(async () => {
        if (!requestId) return;
        setAdvicesLoading(true);
        try {
            const data = await bankAdviceApi.list({ payroll_run_id: requestId });
            setAdvices(Array.isArray(data) ? data : []);
        } catch {
            // Same reasoning as the vouchers: the run must still render.
            setAdvices([]);
        } finally {
            setAdvicesLoading(false);
        }
    }, [requestId]);

    useEffect(() => {
        loadDetails();
        loadVouchers();
        loadAdvices();
        loadErpReadiness();
    }, [loadDetails, loadVouchers, loadAdvices, loadErpReadiness]);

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

    const handleWorkflowSuccess = useCallback(async () => {
        await Promise.all([
            loadDetails(true),
            loadVouchers(),
            loadAdvices(),
        ]);
    }, [loadDetails, loadVouchers, loadAdvices]);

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
            const skipped = res?.calculation_errors || [];
            // Run-level warnings — a mess fooding sheet still unfinalized, say. Nobody was
            // skipped, so these must not be counted as people, but they do change what the
            // run pays and are worth stopping on before approval.
            const notices = res?.calculation_warnings || [];
            if (skipped.length > 0 || notices.length > 0) {
                setCalculationWarnings(skipped);
                setCalculationNotices(notices);
                const parts = [];
                if (skipped.length > 0) parts.push(`${skipped.length} employee(s) were skipped`);
                if (notices.length > 0) parts.push(`${notices.length} thing(s) need a look`);
                showToast(
                    `${isRecalculate ? 'Recalculation' : 'Calculation'} completed, but ${parts.join(' and ')}.`,
                    'warning'
                );
                calculateModal.hide();
                return;
            }

            setCalculationWarnings([]);
            setCalculationNotices([]);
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
            // Both together: the modal needs the roster to select from and the settings to
            // open on, and fetching them in series would show an empty method picker for as
            // long as the roster takes on a large run.
            //
            // The settings read is allowed to fail on its own. It only decides what the
            // modal opens on, and every one of those values is changeable in the modal — so
            // losing it costs a preselection, while refusing to open the modal over it costs
            // the payment.
            const [data, settings] = await Promise.all([
                payrollRunApi.fetchPayrollEmployees(requestId),
                payrollRunApi.getDisbursementSettings(companyId).catch(() => null),
            ]);
            setEmployeesList(Object.entries(data || {}).map(([id, info]) => ({ id, ...info })));
            setDisbursementSettings(settings);
            markPaidModal.show();
        } catch (err) {
            showToast(err.message || 'Failed to fetch payroll employees.', 'danger');
        } finally {
            setLoadingEmployees(false);
        }
    };

    /**
     * Submit the disbursement the modal assembled.
     *
     * No separate confirmation step any more. The modal's own last step is the confirmation
     * — it shows who is being paid, by what method, out of which account, and what it adds
     * up to by method and by location — which is a great deal more informative than the
     * "are you sure?" it replaces, and asking twice after showing that reads as a system
     * that does not trust its own review screen.
     *
     * The modal stays open on failure so the whole selection, method and account choice
     * survive the error. That matters most exactly when it fails: rebuilding a 300-employee
     * batch by hand because the ledger rejected a cost centre is not a reasonable ask.
     */
    const handleSubmitMarkPaid = async (instruction) => {
        setMarkPaidLoading(true);
        try {
            await payrollRunApi.markPaid(requestId, instruction);
            showToast('Payroll disbursed successfully.', 'success');
            markPaidModal.hide();
            // Reload both: disbursing posts a voucher, and the run is not marked paid unless
            // it did, so the two always change together.
            // Advices too: disbursing against one marks it Disbursed.
            await Promise.all([loadDetails(), loadVouchers(), loadAdvices()]);
        } catch (err) {
            showToast(err.message || 'Failed to disburse payroll run.', 'danger');
        } finally {
            setMarkPaidLoading(false);
        }
    };

    /**
     * Open the advice modal, which fetches its own candidates.
     *
     * It used to be handed the run's employee roster from here. That payload carries
     * no net salary and no paid flag, so the modal's filter for both emptied the list
     * and every advice screen read "0 employees selected". The modal now asks
     * `bank-advice/eligible-employees/`, which is answered from the same payroll
     * records the generator reads — so the picker cannot disagree with the letter.
     */
    const handleGenerateAdvice = () => bankAdviceModal.show();

    const standaloneActions = details?.can_view_payroll_records ? (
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
    ) : null;

    const extraActions = (
        <>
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
        </>
    );

    /**
     * Whether ERP has said, in so many words, that this company cannot be paid.
     *
     * Strictly `=== false`. An older ERP that predates the accrual/disbursement split omits
     * the field, and an unreachable one leaves `erpReadiness` null — neither is evidence of
     * a misconfiguration, and treating either as one would stop payroll over a network
     * blip. So the gate fails **open**: it closes only on an explicit no. The backend still
     * refuses a genuinely unpayable run, with the account named; this only moves that answer
     * to before the batch is assembled instead of after it is submitted.
     */
    const disbursementBlockers = erpReadiness?.disbursement_blockers || [];
    const cannotDisburse = erpReadiness?.disbursement_ready === false;

    /**
     * Disburse is a `postAction`, not an `extraAction`.
     *
     * `DetailsActionsRenderer` renders extras leftmost and enforces an order for the
     * standard buttons; the forward, money-moving action belongs rightmost, which is
     * where loan and advance already put theirs. Sitting among Calculate and Finalize
     * put the irreversible button next to the repeatable ones.
     */
    const postActions = details?.can_mark_as_paid && can.markAsPay ? (
        <AppButton
            variant="primary"
            size="sm"
            onClick={handleMarkPaid}
            icon="solar:dollar-minimalistic-broken"
            loading={markPaidLoading || loadingEmployees}
            disabled={isCalculating || actionLoading || loadingEmployees || cannotDisburse}
            // A disabled button with no explanation is the thing this was meant to fix, so
            // the reason travels with it. `title` survives the disabled state; a tooltip
            // wrapper would not, because a disabled control fires no mouse events.
            title={cannotDisburse
                ? `Payroll cannot be disbursed for this company. ${disbursementBlockers.join(' ')}`
                : undefined}
        >
            Disburse
        </AppButton>
    ) : null;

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

    /**
     * One tile for the whole ledger position, worst news first.
     *
     * A failed accrual outranks everything: it posts from a background task, so if it
     * is not surfaced here nobody sees it until the month does not reconcile. Below
     * that, "awaiting posting" is its own state rather than a kind of success —
     * a SUBMITTED voucher is balanced but moves no GL balance, so a month that looks
     * accrued on this page and empty on the trial balance is exactly what this warns
     * about.
     */
    const voucherSummary = (() => {
        const raised = (vouchers?.accrual ? 1 : 0) + (vouchers?.disbursements?.length || 0);
        if (vouchers?.has_failure) {
            return {
                value: 'Failed',
                variant: 'danger',
                icon: 'solar:danger-triangle-broken',
                sub: 'a posting was rejected by ERP',
            };
        }
        if (!raised) {
            return {
                value: 'None',
                variant: 'secondary',
                icon: 'solar:document-broken',
                sub: 'accrual posts on approval',
            };
        }
        if (vouchers?.awaiting_posting_count > 0) {
            return {
                value: `${vouchers.awaiting_posting_count} pending`,
                variant: 'warning',
                icon: 'solar:clock-circle-broken',
                sub: `${formatCurrency(vouchers.total_awaiting_posting)} not yet posted`,
            };
        }
        return {
            value: `${raised} posted`,
            variant: 'success',
            icon: 'solar:check-circle-broken',
            sub: formatCurrency(vouchers?.total_posted),
        };
    })();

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
                    isHrm={true}
                    fallbackUrl={fallbackUrl}
                    onDeleteSuccess={handleDeleteSuccess}
                    onWorkflowSuccess={handleWorkflowSuccess}
                    onSignatorySuccess={handleWorkflowSuccess}
                    historyFetchData={() => payrollRunApi.getHistory(requestId)}
                    historyModelName={`Payroll Run #${details?.id}`}
                    standaloneActions={standaloneActions}
                    extraActions={extraActions}
                    postActions={postActions}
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

                {/* Why the Disburse button is greyed out. Shown only when this run is
                    otherwise ready to pay — on a draft or an already-paid run the company's
                    bank configuration is not yet anybody's problem, and saying so there would
                    be noise on every run in the system. Not dismissible: it states a
                    condition that is still true after it is dismissed. */}
                {cannotDisburse && details?.can_mark_as_paid && (
                    <div className="alert alert-warning d-flex align-items-start gap-2 mb-3" role="alert">
                        <IconifyIcon icon="mdi:alert-outline" className="fs-4 flex-shrink-0" />
                        <div className="flex-grow-1">
                            <div className="fw-semibold mb-1">
                                This company is not ready for payroll disbursement.
                            </div>
                            <ul className="mb-0 ps-3 small">
                                {disbursementBlockers.map((blocker) => (
                                    <li key={blocker}>{blocker}</li>
                                ))}
                            </ul>
                            <div className="small mt-2">
                                Fix it under Accounting &gt; Payroll Accounting Configuration.
                                Approving and accruing this run is unaffected — only paying it
                                is blocked.
                            </div>
                        </div>
                    </div>
                )}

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

                {/* Run-level conditions, kept apart from the skipped-employee list above:
                    these cost money without skipping anybody, so counting them as people
                    misreports both the number and what went wrong. */}
                {calculationNotices.length > 0 && (
                    <div className="alert alert-warning d-flex align-items-start gap-2 mb-3" role="alert">
                        <IconifyIcon icon="mdi:information-outline" className="fs-4 flex-shrink-0" />
                        <div className="flex-grow-1">
                            <div className="fw-semibold mb-1">
                                Everyone was calculated, but check this before you approve
                            </div>
                            <ul className="mb-2 ps-3 small">
                                {calculationNotices.map((notice, index) => (
                                    <li key={index}>{notice}</li>
                                ))}
                            </ul>
                            <AppButton
                                size="sm"
                                variant="outline-secondary"
                                onClick={() => setCalculationNotices([])}
                            >
                                Dismiss
                            </AppButton>
                        </div>
                    </div>
                )}

                {/* The questions somebody opens a payroll run to answer, above the
                    detail cards rather than buried in a card beside them. Theme-safe by
                    construction — `KpiTile` colours from CSS variables, which is what
                    replaced the 55 lines of hand-written dark-mode overrides this page
                    used to carry. */}
                {details?.can_view_payroll_records && (
                    <>
                        <Row className="g-2 mb-2">
                            <Col xs={6} lg={3} xl>
                                <KpiTile
                                    label="Gross Pay"
                                    value={formatCurrency(grossPay)}
                                    icon="solar:banknote-broken"
                                    variant="success"
                                    sub={`${details?.total_employees || 0} employees`}
                                />
                            </Col>
                            <Col xs={6} lg={3} xl>
                                <KpiTile
                                    label="Deductions"
                                    value={formatCurrency(deductions)}
                                    icon="solar:minus-circle-broken"
                                    variant="danger"
                                    sub={grossPay > 0
                                        ? `${((deductions / grossPay) * 100).toFixed(1)}% of gross`
                                        : '—'}
                                />
                            </Col>
                            <Col xs={6} lg={3} xl>
                                <KpiTile
                                    label="Net Pay"
                                    value={formatCurrency(netPay)}
                                    icon="solar:wallet-money-broken"
                                    variant="primary"
                                    sub="what employees receive"
                                />
                            </Col>
                            <Col xs={6} lg={3} xl>
                                <KpiTile
                                    label="Disbursed"
                                    value={formatCurrency(totalPaidAmount)}
                                    icon="solar:check-circle-broken"
                                    variant="success"
                                    sub={`${totalPaidCount} of ${details?.total_employees || 0} paid`}
                                />
                            </Col>
                            <Col xs={6} lg={3} xl>
                                <KpiTile
                                    label="Outstanding"
                                    value={formatCurrency(totalUnpaidAmount)}
                                    icon="solar:clock-circle-broken"
                                    variant={totalUnpaidAmount > 0 ? 'warning' : 'success'}
                                    sub={totalUnpaidAmount > 0
                                        ? `${totalUnpaidCount} still to pay`
                                        : 'everyone paid'}
                                />
                            </Col>
                        </Row>

                        {/* The second row is about the run's paperwork rather than its
                            arithmetic — where it is being paid, and whether the ledger and
                            the bank have caught up with it. */}
                        <Row className="g-2 mb-3">
                            <Col xs={6} lg={3}>
                                <KpiTile
                                    label="Locations"
                                    value={locationsList.length || '—'}
                                    icon="solar:map-point-broken"
                                    variant="info"
                                    sub={locationsList.slice(0, 2).join(', ') || 'none assigned'}
                                    title={locationsList.join(', ')}
                                    onClick={locationsList.length > 2 ? locationsModal.show : undefined}
                                />
                            </Col>
                            <Col xs={6} lg={3}>
                                <KpiTile
                                    label="Headcount"
                                    value={details?.total_employees ?? '—'}
                                    icon="solar:users-group-rounded-broken"
                                    variant="secondary"
                                    sub={details?.pay_period_name || ''}
                                />
                            </Col>
                            <Col xs={6} lg={3}>
                                <KpiTile
                                    label="Vouchers"
                                    value={voucherSummary.value}
                                    icon={voucherSummary.icon}
                                    variant={voucherSummary.variant}
                                    sub={voucherSummary.sub}
                                />
                            </Col>
                            <Col xs={6} lg={3}>
                                <KpiTile
                                    label="Bank Advices"
                                    value={advices.length || '—'}
                                    icon="solar:letter-broken"
                                    variant={advices.length ? 'primary' : 'secondary'}
                                    sub={advices.length
                                        ? `${advices.filter((a) => a.status === 'DISBURSED').length} disbursed`
                                        : 'none raised'}
                                />
                            </Col>
                        </Row>
                    </>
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
                            <DetailsCard title="Where the Money Went">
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
                            onRetry={handleRetryVouchers}
                            retrying={retryingVouchers}
                        />
                    </Col>
                </Row>

                {/* What the bank was told to pay. Only offered once the run is approved —
                    an advice for unapproved figures instructs a payment that may still
                    change under it, which is what the backend refuses. */}
                {/* Run → accrual → advice → batch → voucher, in one line per payment.
                    The pieces were already on the page; what was missing was the link
                    between the letter given to the bank and the voucher that recorded
                    the payment. */}
                <Row className="g-3 mt-1">
                    <Col md={12}>
                        <PayrollDocumentTrace
                            vouchers={vouchers}
                            advices={advices}
                            companyId={companyId}
                            payrollRun={details}
                            loading={vouchersLoading || advicesLoading}
                        />
                    </Col>
                </Row>

                <Row className="g-3 mt-1">
                    <Col md={12}>
                        <BankAdvicesCard
                            advices={advices}
                            companyId={companyId}
                            loading={advicesLoading}
                            onGenerate={details?.can_mark_as_paid ? handleGenerateAdvice : null}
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

                <PayrollDisbursementModal
                    show={markPaidModal.open}
                    onHide={markPaidModal.hide}
                    onSubmit={handleSubmitMarkPaid}
                    employees={employeesList}
                    companyId={companyId}
                    settings={disbursementSettings}
                    advices={advices}
                    submitting={markPaidLoading}
                />

                <GenerateBankAdviceModal
                    show={bankAdviceModal.open}
                    onHide={bankAdviceModal.hide}
                    payrollRun={{ id: requestId, company: companyId }}
                    onGenerated={loadAdvices}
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

                {/* The disbursement modal reviews and confirms in its own last step, so it
                    no longer routes through ActionConfirmModal — and no longer needs the
                    re-show hook that used to bring the selection back after cancelling. */}
                <ActionConfirmModal {...confirmModalProps} />
            </>
        </PageAccessGuard>
    );
};

export default PayrollRunDetailsPage;
