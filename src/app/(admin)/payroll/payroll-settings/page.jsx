'use client';

import { useState, useCallback } from 'react';
import { Col, Row, Card, CardBody, CardHeader, CardTitle, Badge, Table } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { showToast } from '@/utils/toast';
import CompanyFilter from '@/components/ui/CompanyFilter';
import HistoryButton from '@/components/ui/HistoryButton';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';

// Module-Specific API and Modals
import { payrollSettingsApi } from './utils/payrollSettingsApi';
import CreatePayrollSettingsModal from './modals/CreatePayrollSettingsModal';
import EditPayrollSettingsModal from './modals/EditPayrollSettingsModal';

export default function PayrollSettingsPage() {
    const FEATURE_NAME = 'payroll-settings';
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME);

    // Static Choices from utils API
    const [choices, setChoices] = useState({
        frequency_choices: {},
        currency_choices: {},
        exemption_choices: {},
    });

    const [settings, setSettings] = useState(null);
    const [fetchingSettings, setFetchingSettings] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Fetch payroll settings for a company
    const fetchSettings = useCallback(async (companyId) => {
        if (!companyId) return;
        setFetchingSettings(true);
        try {
            const data = await payrollSettingsApi.getCompanySettings(companyId);
            setSettings(data);
        } catch (err) {
            console.warn('Failed to fetch settings, probably not configured:', err);
            setSettings(null);
        } finally {
            setFetchingSettings(false);
        }
    }, []);

    // 1. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(
        async () => {
            try {
                const res = await payrollSettingsApi.getUtils({ static: 'true' });
                if (res) {
                    setChoices({
                        frequency_choices: res.frequency_choices || {},
                        currency_choices: res.currency_choices || {},
                        exemption_choices: res.exemption_choices || {},
                    });
                    return res.companies || [];
                }
            } catch (err) {
                console.error('Error fetching payroll settings utils:', err);
            }
            return [];
        },
        {
            onCompanySelected: (id) => {
                fetchSettings(id);
            },
        }
    );

    // 2. Modals Control
    const createModal = useModal();
    const editModal = useModal();

    // 3. Record Actions (Auditing, Deletion)
    const recordActions = useRecordActions({
        modelName: 'Payroll Settings',
        selectedCompany: company,
        deleteApiFn: payrollSettingsApi.delete,
        historyApiFn: payrollSettingsApi.getHistory,
        modelHistoryApiFn: payrollSettingsApi.getHistory,
        recordLabel: (row) => row?.company_name || 'Payroll Settings',
        onDeleteSuccess: () => {
            fetchSettings(company);
        },
    });

    // 4. Save/Update Actions
    const handleCreateSettings = async (data) => {
        setSubmitting(true);
        try {
            await payrollSettingsApi.create(data);
            showToast('Payroll settings initialized successfully.', 'success');
            createModal.hide();
            fetchSettings(company);
        } catch (err) {
            showToast(err.message || 'Failed to initialize payroll settings.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdateSettings = async (data) => {
        if (!settings || !settings.id) return;
        setSubmitting(true);
        try {
            await payrollSettingsApi.update(settings.id, data);
            showToast('Payroll settings updated successfully.', 'success');
            editModal.hide();
            fetchSettings(company);
        } catch (err) {
            showToast(err.message || 'Failed to update payroll settings.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const formatBoolean = (val) => {
        return val ? (
            <Badge bg="success-subtle" className="text-success fs-12 px-2 py-1">Enabled</Badge>
        ) : (
            <Badge bg="secondary-subtle" className="text-secondary fs-12 px-2 py-1">Disabled</Badge>
        );
    };

    const formatCurrency = (amount) => {
        if (amount === undefined || amount === null) return '-';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                initLoading={permissionsLoading || initLoading || (fetchingSettings && !settings)}
                subName="Payroll"
                title="Payroll Settings"
            >
                <PageTitle title="Payroll Settings" />

                {/* Company Context & Top Actions Row */}
                <Card className="mb-4 shadow-sm border-0 card-glass">
                    <CardBody className="py-3">
                        <Row className="align-items-center g-3">
                            <Col md={6}>
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted fw-medium fs-13 text-nowrap">Select Company:</span>
                                    <CompanyFilter
                                        options={companies}
                                        value={company}
                                        onChange={(e) => handleCompanyChange(e.target.value)}
                                        valueKey="id"
                                        labelKey={(c) => c.name || c.company_name}
                                        label={null}
                                        size="sm"
                                        style={{ maxWidth: '320px' }}
                                    />
                                </div>
                            </Col>
                            <Col md={6} className="text-md-end">
                                {settings && (
                                    <div className="d-flex gap-2 justify-content-md-end justify-content-start mt-2 mt-md-0">
                                        {can.update && (
                                            <AppButton
                                                variant="primary"
                                                icon="ri:edit-line"
                                                onClick={editModal.show}
                                                className="shadow-sm"
                                            >
                                                Edit Settings
                                            </AppButton>
                                        )}
                                        {can.delete && (
                                            <AppButton
                                                variant="danger"
                                                icon="ri:refresh-line"
                                                onClick={() => recordActions.deleteConfirmModal.show(settings)}
                                                className="shadow-sm"
                                            >
                                                Reset Settings
                                            </AppButton>
                                        )}
                                        {can.auditView && (
                                            <HistoryButton
                                                onClick={() => recordActions.recordHistoryModal.show(settings)}
                                            />
                                        )}
                                        {can.auditViewModel && (
                                            <ModelHistoryButton
                                                onClick={recordActions.modelHistoryModal.show}
                                            />
                                        )}
                                    </div>
                                )}
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* Empty State Callout when Settings do not exist */}
                {!fetchingSettings && !settings && (
                    <Card className="border-dashed border-primary bg-primary-subtle text-center py-5 shadow-sm">
                        <CardBody className="py-4">
                            <div
                                className="avatar avatar-lg bg-primary text-primary rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center shadow"
                                style={{ width: '64px', height: '64px' }}
                            >
                                <IconifyIcon icon="ri:settings-5-line" className="fs-32 text-white" />
                            </div>
                            <h4 className="fw-semibold mb-2 text-primary">Initialize Payroll Settings</h4>
                            <p className="text-muted mx-auto mb-4" style={{ maxWidth: '520px' }}>
                                Payroll rules, payment dates, tax options, and overtime calculations have not been configured for the selected company yet. Configure them now to start processing salaries.
                            </p>
                            {can.create && (
                                <AppButton
                                    variant="primary"
                                    icon="ri:add-circle-line"
                                    onClick={createModal.show}
                                    className="px-4 py-2 shadow"
                                >
                                    Configure Payroll Settings
                                </AppButton>
                            )}
                        </CardBody>
                    </Card>
                )}

                {/* Structured Settings Dashboard when Settings exist */}
                {settings && (
                    <Row className="g-4">
                        <Col lg={6}>
                            {/* Section 1: General & Pay Period */}
                            <Card className="shadow-sm border-0 mb-4 h-100">
                                <CardHeader className="bg-light border-0 d-flex align-items-center py-3">
                                    <div className="avatar avatar-sm bg-primary-subtle text-primary rounded-circle me-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <IconifyIcon icon="ri:calendar-event-line" className="fs-18" />
                                    </div>
                                    <CardTitle className="mb-0 fs-15 fw-semibold text-dark">General & Pay Period</CardTitle>
                                </CardHeader>
                                <CardBody className="p-0">
                                    <Table hover responsive className="mb-0 align-middle fs-13">
                                        <tbody>
                                            <tr>
                                                <td className="text-muted ps-4 py-3" style={{ width: '50%' }}>Payroll Frequency</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {choices.frequency_choices[settings.payroll_frequency] || settings.payroll_frequency}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="text-muted ps-4 py-3">Default Currency</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {choices.currency_choices[settings.currency] || settings.currency} ({settings.currency})
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="text-muted ps-4 py-3">Pay Period Range</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    Day {settings.pay_period_start_day} to Day {settings.pay_period_end_day}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="text-muted ps-4 py-3">Default Payment Date</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    Day {settings.default_payment_date} of the following month
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="text-muted ps-4 py-3">Standard Month basis</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {settings.use_fixed_30_days ? 'Fixed 30 Days' : 'Actual Days of Month'}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </Table>
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            {/* Section 2: Overtime Settings */}
                            <Card className="shadow-sm border-0 mb-4 h-100">
                                <CardHeader className="bg-light border-0 d-flex align-items-center py-3">
                                    <div className="avatar avatar-sm bg-success-subtle text-success rounded-circle me-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <IconifyIcon icon="ri:time-line" className="fs-18" />
                                    </div>
                                    <CardTitle className="mb-0 fs-15 fw-semibold text-dark">Overtime Settings</CardTitle>
                                </CardHeader>
                                <CardBody className="p-0">
                                    <Table hover responsive className="mb-0 align-middle fs-13">
                                        <tbody>
                                            <tr>
                                                <td className="text-muted ps-4 py-3" style={{ width: '50%' }}>Overtime Calculation</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {formatBoolean(settings.overtime_calculation_enabled)}
                                                </td>
                                            </tr>
                                            {settings.overtime_calculation_enabled && (
                                                <>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Standard Daily Working Hours</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {settings.standard_working_hours_per_day} hrs
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Overtime Multiplier Rate</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {settings.overtime_multiplier}x standard rate
                                                        </td>
                                                    </tr>
                                                </>
                                            )}
                                        </tbody>
                                    </Table>
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            {/* Section 3: Tax & Statutory Settings */}
                            <Card className="shadow-sm border-0 mb-4">
                                <CardHeader className="bg-light border-0 d-flex align-items-center py-3">
                                    <div className="avatar avatar-sm bg-warning-subtle text-warning rounded-circle me-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <IconifyIcon icon="ri:percent-line" className="fs-18" />
                                    </div>
                                    <CardTitle className="mb-0 fs-15 fw-semibold text-dark">Tax & Statutory Settings</CardTitle>
                                </CardHeader>
                                <CardBody className="p-0">
                                    <Table hover responsive className="mb-0 align-middle fs-13">
                                        <tbody>
                                            <tr>
                                                <td className="text-muted ps-4 py-3" style={{ width: '50%' }}>Tax Calculation</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {formatBoolean(settings.tax_calculation_enabled)}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="text-muted ps-4 py-3">Auto Statutory Deductions</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {formatBoolean(settings.auto_calculate_statutory_deductions)}
                                                </td>
                                            </tr>
                                            {settings.tax_calculation_enabled && (
                                                <>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Fiscal Year Range</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {settings.fiscal_start} to {settings.fiscal_end}
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Exemption Type</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {choices.exemption_choices[settings.exemption_type] || settings.exemption_type}
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Exemption Amount</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {formatCurrency(settings.exemption_amount)} {settings.currency}
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Company Tax Percentage</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {settings.company_tax_percentage}%
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Rebate Percentage</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {settings.rebate_percentage}%
                                                        </td>
                                                    </tr>
                                                </>
                                            )}
                                        </tbody>
                                    </Table>
                                </CardBody>
                            </Card>
                        </Col>

                        <Col lg={6}>
                            {/* Section 4: Rules & Late Penalty Settings */}
                            <Card className="shadow-sm border-0 mb-4">
                                <CardHeader className="bg-light border-0 d-flex align-items-center py-3">
                                    <div className="avatar avatar-sm bg-danger-subtle text-danger rounded-circle me-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                                        <IconifyIcon icon="ri:alert-line" className="fs-18" />
                                    </div>
                                    <CardTitle className="mb-0 fs-15 fw-semibold text-dark">Rules & Penalty Settings</CardTitle>
                                </CardHeader>
                                <CardBody className="p-0">
                                    <Table hover responsive className="mb-0 align-middle fs-13">
                                        <tbody>
                                            <tr>
                                                <td className="text-muted ps-4 py-3" style={{ width: '50%' }}>Allow Negative Net Pay</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {formatBoolean(settings.allow_negative_pay)}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="text-muted ps-4 py-3">Round to Nearest Cent</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {formatBoolean(settings.round_to_nearest_cent)}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="text-muted ps-4 py-3">Allow Late Attendance Penalty</td>
                                                <td className="fw-semibold text-dark pe-4 py-3">
                                                    {formatBoolean(settings.allow_late_penalty)}
                                                </td>
                                            </tr>
                                            {settings.allow_late_penalty && (
                                                <>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Late Penalty Amount</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {formatCurrency(settings.late_days_amount)} {settings.currency}
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Late Days Threshold</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {settings.late_days_threshold} days
                                                        </td>
                                                    </tr>
                                                    <tr>
                                                        <td className="text-muted ps-4 py-3">Late Penalty Percentage</td>
                                                        <td className="fw-semibold text-dark pe-4 py-3">
                                                            {settings.late_penalty_percentage}%
                                                        </td>
                                                    </tr>
                                                </>
                                            )}
                                        </tbody>
                                    </Table>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Create & Edit Settings Overlay Modals */}
                <CreatePayrollSettingsModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleCreateSettings}
                    companies={companies}
                    preselectedCompany={company}
                    choices={choices}
                    submitting={submitting}
                />

                <EditPayrollSettingsModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdateSettings}
                    record={settings}
                    companies={companies}
                    choices={choices}
                    submitting={submitting}
                />

                {/* Audit & Reset Action Dialogs */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
}
