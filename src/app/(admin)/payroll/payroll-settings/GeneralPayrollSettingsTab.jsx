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
import PayrollSettingsFilters from './components/PayrollSettingsFilters';
import SettingsCard from './components/SettingsCard';
import DisbursementSettingsCard from './components/DisbursementSettingsCard';

// Module-Specific API and Modals
import { payrollSettingsApi } from './utils/payrollSettingsApi';
import CreatePayrollSettingsModal from './modals/CreatePayrollSettingsModal';
import EditPayrollSettingsModal from './modals/EditPayrollSettingsModal';

/**
 * The General tab of the payroll settings page.
 *
 * This was `page.jsx` verbatim until attendance pay rules gained a tab beside it; the
 * body below is unchanged. `page.jsx` is now the tab host and owns the PageTitle,
 * which is why this renders one only when it is used standalone.
 */
export function GeneralPayrollSettingsTab({ isTab = false }) {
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
    const [cardHovered, setCardHovered] = useState(false);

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
                {!isTab && <PageTitle title="Payroll Settings" />}

                {/* Standardized Filters and Actions */}
                <PayrollSettingsFilters
                    companies={companies}
                    company={company}
                    onCompanyChange={handleCompanyChange}
                    settings={settings}
                    can={can}
                    onEditSettings={editModal.show}
                    onResetSettings={() => recordActions.deleteConfirmModal.show(settings)}
                    onRecordHistory={() => recordActions.recordHistoryModal.show(settings)}
                    onModelHistory={recordActions.modelHistoryModal.show}
                    fetchingSettings={fetchingSettings}
                />

                {/* Empty State Callout when Settings do not exist */}
                {!fetchingSettings && !settings && (
                    <div className="d-flex justify-content-center my-5">
                        <Card 
                            className="border-0 text-center py-5 card-glass" 
                            onMouseEnter={() => setCardHovered(true)}
                            onMouseLeave={() => setCardHovered(false)}
                            style={{ 
                                maxWidth: '600px', 
                                borderRadius: '20px',
                                transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                                transform: cardHovered ? 'translateY(-6px)' : 'none',
                                boxShadow: cardHovered
                                    ? '0 25px 50px -12px rgba(96, 75, 235, 0.18), 0 1px 4px rgba(0, 0, 0, 0.04)'
                                    : '0 10px 30px -10px rgba(96, 75, 235, 0.1), 0 1px 3px rgba(0, 0, 0, 0.05)',
                                border: '1px solid rgba(96, 75, 235, 0.08)'
                            }}
                        >
                            <CardBody className="py-4 px-5">
                                <div
                                    className="d-flex align-items-center justify-content-center mx-auto mb-4"
                                    style={{
                                        width: '84px',
                                        height: '84px',
                                        borderRadius: '26px',
                                        background: cardHovered 
                                            ? 'linear-gradient(135deg, rgba(96, 75, 235, 0.25) 0%, rgba(96, 75, 235, 0.08) 100%)'
                                            : 'linear-gradient(135deg, rgba(96, 75, 235, 0.15) 0%, rgba(96, 75, 235, 0.05) 100%)',
                                        color: 'var(--bs-primary, #604beb)',
                                        border: cardHovered ? '1px solid rgba(96, 75, 235, 0.3)' : '1px solid rgba(96, 75, 235, 0.15)',
                                        transition: 'all 0.4s ease-in-out',
                                        transform: cardHovered ? 'rotate(15deg) scale(1.05)' : 'none',
                                    }}
                                >
                                    <IconifyIcon icon="solar:settings-bold-duotone" style={{ fontSize: '44px' }} />
                                </div>
                                <h3 className="fw-bold mb-3 text-dark">Initialize Payroll Settings</h3>
                                <p className="text-muted fs-14 line-height-base mb-4 mx-auto" style={{ maxWidth: '485px' }}>
                                    Payroll rules, payment dates, tax options, and overtime calculations have not been configured for this company yet. Set them up now to enable salary processing.
                                </p>
                                {can.create && (
                                    <AppButton
                                        variant="primary"
                                        icon="ri:add-circle-line"
                                        onClick={createModal.show}
                                        className="px-4 py-2 shadow-sm fs-14 fw-semibold"
                                        style={{ borderRadius: '10px' }}
                                    >
                                        Configure Payroll Settings
                                    </AppButton>
                                )}
                            </CardBody>
                        </Card>
                    </div>
                )}

                {/* Structured Settings Dashboard when Settings exist */}
                {settings && (
                    <Row className="g-4">
                        <style dangerouslySetInnerHTML={{
                            __html: `
                            .card-settings {
                                border: 1px solid rgba(96, 75, 235, 0.08) !important;
                                border-radius: 16px !important;
                                box-shadow: 0 10px 30px -10px rgba(96, 75, 235, 0.06), 0 1px 3px rgba(0, 0, 0, 0.03) !important;
                                overflow: hidden;
                                transition: all 0.3s ease;
                            }
                            .card-settings:hover {
                                transform: translateY(-4px);
                                box-shadow: 0 15px 35px -12px rgba(96, 75, 235, 0.12), 0 1px 4px rgba(0, 0, 0, 0.04) !important;
                            }
                            .card-header-custom {
                                border-bottom: 1px solid rgba(96, 75, 235, 0.08) !important;
                                background: transparent !important;
                            }
                            .setting-row {
                                display: flex;
                                align-items: center;
                                justify-content: space-between;
                                padding: 11px 16px;
                                border-bottom: 1px solid rgba(0, 0, 0, 0.03);
                                transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
                            }
                            .setting-row:last-child {
                                border-bottom: none;
                            }
                            .setting-row:hover {
                                background-color: rgba(96, 75, 235, 0.04);
                            }
                        `
                        }} />

                        <Col lg={3} md={6}>
                            <SettingsCard
                                title="General & Pay Period"
                                icon="ri:calendar-line"
                                variant="primary"
                                items={[
                                    {
                                        icon: 'ri:calendar-line',
                                        label: 'Frequency',
                                        value: choices.frequency_choices[settings.payroll_frequency] || settings.payroll_frequency
                                    },
                                    {
                                        icon: 'ri:money-dollar-circle-line',
                                        label: 'Currency',
                                        value: settings.currency
                                    },
                                    {
                                        icon: 'ri:split-cells-horizontal',
                                        label: 'Range',
                                        value: `Day ${settings.pay_period_start_day} - ${settings.pay_period_end_day}`
                                    },
                                    {
                                        icon: 'ri:calendar-todo-line',
                                        label: 'Pay Date',
                                        value: `Day ${settings.default_payment_date}`
                                    },
                                    {
                                        icon: 'ri:time-line',
                                        label: 'Month Basis',
                                        value: settings.use_fixed_30_days ? 'Fixed 30 Days' : 'Actual Days'
                                    }
                                ]}
                            />
                        </Col>

                        <Col lg={3} md={6}>
                            <SettingsCard
                                title="Overtime Settings"
                                icon="ri:time-line"
                                variant="success"
                                items={[
                                    {
                                        icon: 'ri:checkbox-circle-line',
                                        label: 'Overtime',
                                        value: formatBoolean(settings.overtime_calculation_enabled)
                                    },
                                    {
                                        icon: 'ri:alarm-warning-line',
                                        label: 'Daily Hours',
                                        value: `${settings.standard_working_hours_per_day} hrs`,
                                        show: settings.overtime_calculation_enabled
                                    },
                                    {
                                        icon: 'ri:calculator-line',
                                        label: 'Multiplier',
                                        value: `${settings.overtime_multiplier}x rate`,
                                        show: settings.overtime_calculation_enabled
                                    }
                                ]}
                            />
                        </Col>

                        <Col lg={3} md={6}>
                            <SettingsCard
                                title="Tax & Statutory"
                                icon="ri:percent-line"
                                variant="warning"
                                items={[
                                    {
                                        icon: 'ri:checkbox-circle-line',
                                        label: 'Tax Calc',
                                        value: formatBoolean(settings.tax_calculation_enabled)
                                    },
                                    {
                                        icon: 'ri:checkbox-circle-line',
                                        label: 'Auto Tax Calc',
                                        value: formatBoolean(settings.auto_calculate_tax),
                                        show: settings.tax_calculation_enabled
                                    },
                                    {
                                        icon: 'ri:checkbox-circle-line',
                                        label: 'Round Tax',
                                        value: formatBoolean(settings.round_tax),
                                        show: settings.tax_calculation_enabled && settings.auto_calculate_tax
                                    },
                                    {
                                        icon: 'ri:file-list-3-line',
                                        label: 'Deductions',
                                        value: formatBoolean(settings.auto_calculate_statutory_deductions),
                                        show: settings.tax_calculation_enabled
                                    },
                                    {
                                        icon: 'ri:play-circle-line',
                                        label: 'Fiscal Start',
                                        value: settings.fiscal_start,
                                        show: settings.tax_calculation_enabled && settings.auto_calculate_tax
                                    },
                                    {
                                        icon: 'ri:stop-circle-line',
                                        label: 'Fiscal End',
                                        value: settings.fiscal_end,
                                        show: settings.tax_calculation_enabled && settings.auto_calculate_tax
                                    },
                                    {
                                        icon: 'ri:shield-line',
                                        label: 'Exemption',
                                        value: choices.exemption_choices[settings.exemption_type] || settings.exemption_type,
                                        show: settings.tax_calculation_enabled && settings.auto_calculate_tax
                                    },
                                    {
                                        icon: 'ri:money-dollar-box-line',
                                        label: 'Amount',
                                        value: `${formatCurrency(settings.exemption_amount)} ${settings.currency}`,
                                        show: settings.tax_calculation_enabled && settings.auto_calculate_tax
                                    },
                                    {
                                        icon: 'ri:percent-line',
                                        label: 'Tax Rate',
                                        value: `${settings.company_tax_percentage}%`,
                                        show: settings.tax_calculation_enabled && settings.auto_calculate_tax
                                    },
                                    {
                                        icon: 'ri:discount-percent-line',
                                        label: 'Rebate',
                                        value: `${settings.rebate_percentage}%`,
                                        show: settings.tax_calculation_enabled && settings.auto_calculate_tax
                                    }
                                ]}
                            />
                        </Col>

                        <Col lg={3} md={6}>
                            <SettingsCard
                                title="Rules & Penalty"
                                icon="ri:alert-line"
                                variant="danger"
                                items={[
                                    {
                                        icon: 'ri:subtract-line',
                                        label: 'Negative Pay',
                                        value: formatBoolean(settings.allow_negative_pay)
                                    },
                                    {
                                        icon: 'ri:copper-coin-line',
                                        label: 'Round Cent',
                                        value: formatBoolean(settings.round_to_nearest_cent)
                                    },
                                    {
                                        icon: 'ri:alert-line',
                                        label: 'Penalty',
                                        value: formatBoolean(settings.allow_late_penalty)
                                    },
                                    {
                                        icon: 'ri:money-dollar-circle-line',
                                        label: 'Amount',
                                        value: `${formatCurrency(settings.late_days_amount)} ${settings.currency}`,
                                        show: settings.allow_late_penalty
                                    },
                                    {
                                        icon: 'ri:calendar-line',
                                        label: 'Threshold',
                                        value: `${settings.late_days_threshold} days`,
                                        show: settings.allow_late_penalty
                                    },
                                    {
                                        icon: 'ri:percent-line',
                                        label: 'Rate',
                                        value: `${settings.late_penalty_percentage}%`,
                                        show: settings.allow_late_penalty
                                    }
                                ]}
                            />
                        </Col>
                    </Row>
                )}

                {/* How this company pays its people, by default. A separate model from the
                    payroll settings above — and readable even before those are initialized,
                    because disbursement has its own defaults already in effect. */}
                <DisbursementSettingsCard
                    companyId={company}
                    canUpdate={can?.update || can?.create}
                />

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

export default GeneralPayrollSettingsTab;
