'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Tabs, Tab, OverlayTrigger, Tooltip } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EditPayrollSettingsModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companies = [],
    choices = {},
    submitting = false,
}) => {
    const [activeTab, setActiveTab] = useState('general');
    const [formData, setFormData] = useState({
        company: '',
        payroll_frequency: 'MONTHLY',
        currency: 'BDT',
        pay_period_start_day: 1,
        pay_period_end_day: 31,
        default_payment_date: 5,
        overtime_calculation_enabled: true,
        standard_working_hours_per_day: '8.00',
        overtime_multiplier: '1.50',
        tax_calculation_enabled: true,
        auto_calculate_tax: true,
        round_tax: true,
        auto_calculate_statutory_deductions: true,
        fiscal_start: '2026-07-01',
        fiscal_end: '2027-06-30',
        exemption_type: 'FIXED',
        exemption_amount: 450000,
        company_tax_percentage: '100.00',
        rebate_percentage: '3.00',
        allow_negative_pay: false,
        round_to_nearest_cent: true,
        allow_late_penalty: false,
        late_days_amount: '500.00',
        late_days_threshold: 3,
        late_penalty_percentage: '80.00',
        use_fixed_30_days: true,
    });

    useEffect(() => {
        if (show && record) {
            setFormData({
                company: record.company || '',
                payroll_frequency: record.payroll_frequency || 'MONTHLY',
                currency: record.currency || 'BDT',
                pay_period_start_day: record.pay_period_start_day ?? 1,
                pay_period_end_day: record.pay_period_end_day ?? 31,
                default_payment_date: record.default_payment_date ?? 5,
                overtime_calculation_enabled: !!record.overtime_calculation_enabled,
                standard_working_hours_per_day: record.standard_working_hours_per_day || '8.00',
                overtime_multiplier: record.overtime_multiplier || '1.50',
                tax_calculation_enabled: !!record.tax_calculation_enabled,
                auto_calculate_tax: record.auto_calculate_tax ?? true,
                round_tax: record.round_tax ?? true,
                auto_calculate_statutory_deductions: !!record.auto_calculate_statutory_deductions,
                fiscal_start: record.fiscal_start || '2026-07-01',
                fiscal_end: record.fiscal_end || '2027-06-30',
                exemption_type: record.exemption_type || 'FIXED',
                exemption_amount: record.exemption_amount || 0,
                company_tax_percentage: record.company_tax_percentage || '100.00',
                rebate_percentage: record.rebate_percentage || '3.00',
                allow_negative_pay: !!record.allow_negative_pay,
                round_to_nearest_cent: !!record.round_to_nearest_cent,
                allow_late_penalty: !!record.allow_late_penalty,
                late_days_amount: record.late_days_amount || '500.00',
                late_days_threshold: record.late_days_threshold ?? 3,
                late_penalty_percentage: record.late_penalty_percentage || '80.00',
                use_fixed_30_days: !!record.use_fixed_30_days,
            });
            setActiveTab('general');
        }
    }, [show, record]);

    const handleInputChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        
        const submissionData = { ...formData };
        if (!submissionData.tax_calculation_enabled || !submissionData.auto_calculate_tax) {
            delete submissionData.round_tax;
            delete submissionData.fiscal_start;
            delete submissionData.fiscal_end;
            delete submissionData.exemption_type;
            delete submissionData.exemption_amount;
            delete submissionData.company_tax_percentage;
            delete submissionData.rebate_percentage;
        }
        
        onSubmit(submissionData);
    };

    const frequencyOptions = choices.frequency_choices || {};
    const currencyOptions = choices.currency_choices || {};
    const exemptionOptions = choices.exemption_choices || {};

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Payroll Settings"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
        >
            <div className="mb-3">
                <CompanyFilter
                    options={companies}
                    value={formData.company}
                    onChange={() => { }}
                    disabled
                    valueKey="id"
                    labelKey={(c) => c.name || c.company_name}
                />
            </div>

            <Tabs
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || 'general')}
                className="mb-3"
            >
                <Tab eventKey="general" title="General & Pay Period">
                    <Row className="g-3 mt-1">
                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    label="Payroll Frequency"
                                    value={formData.payroll_frequency}
                                    onChange={(e) => handleInputChange('payroll_frequency', e.target.value)}
                                    options={Object.entries(frequencyOptions).map(([key, val]) => ({ value: key, label: val }))}
                                    showIcon={false}
                                    isClearable={false}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <UniversalSearchableDropdown
                                    label="Currency"
                                    value={formData.currency}
                                    onChange={(e) => handleInputChange('currency', e.target.value)}
                                    options={Object.entries(currencyOptions).map(([key, val]) => ({ value: key, label: val }))}
                                    showIcon={false}
                                    isClearable={false}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Pay Period Start Day</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    max="31"
                                    value={formData.pay_period_start_day}
                                    onChange={(e) => handleInputChange('pay_period_start_day', parseInt(e.target.value) || '')}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Pay Period End Day</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    max="31"
                                    value={formData.pay_period_end_day}
                                    onChange={(e) => handleInputChange('pay_period_end_day', parseInt(e.target.value) || '')}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label>Default Payment Date</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    max="31"
                                    value={formData.default_payment_date}
                                    onChange={(e) => handleInputChange('default_payment_date', parseInt(e.target.value) || '')}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Check
                                type="switch"
                                id="edit-use-fixed-30-days"
                                label="Use Fixed 30 Days (Standard month calculation)"
                                checked={formData.use_fixed_30_days}
                                onChange={(e) => handleInputChange('use_fixed_30_days', e.target.checked)}
                            />
                        </Col>
                    </Row>
                </Tab>

                <Tab eventKey="overtime" title="Overtime & Rules">
                    <Row className="g-3 mt-1">
                        <Col md={12}>
                            <Form.Check
                                type="switch"
                                id="edit-ot-enabled"
                                label="Enable Overtime Calculation"
                                checked={formData.overtime_calculation_enabled}
                                onChange={(e) => handleInputChange('overtime_calculation_enabled', e.target.checked)}
                            />
                        </Col>

                        {formData.overtime_calculation_enabled && (
                            <>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Standard Working Hours Per Day</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            value={formData.standard_working_hours_per_day}
                                            onChange={(e) => handleInputChange('standard_working_hours_per_day', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Overtime Multiplier</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            value={formData.overtime_multiplier}
                                            onChange={(e) => handleInputChange('overtime_multiplier', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                            </>
                        )}

                        <Col md={6} className="mt-4">
                            <Form.Check
                                type="switch"
                                id="edit-negative-pay"
                                label="Allow Negative Pay"
                                checked={formData.allow_negative_pay}
                                onChange={(e) => handleInputChange('allow_negative_pay', e.target.checked)}
                            />
                        </Col>

                        <Col md={6} className="mt-4">
                            <Form.Check
                                type="switch"
                                id="edit-round-cent"
                                label="Round to Nearest Cent"
                                checked={formData.round_to_nearest_cent}
                                onChange={(e) => handleInputChange('round_to_nearest_cent', e.target.checked)}
                            />
                        </Col>
                    </Row>
                </Tab>

                <Tab eventKey="tax" title="Tax & Deductions">
                    <Row className="g-3 mt-1">
                        <Col md={formData.tax_calculation_enabled ? (formData.auto_calculate_tax ? 3 : 4) : 12}>
                            <Form.Check
                                type="switch"
                                id="edit-tax-enabled"
                                label="Enable Tax Calculation"
                                checked={formData.tax_calculation_enabled}
                                onChange={(e) => handleInputChange('tax_calculation_enabled', e.target.checked)}
                            />
                        </Col>

                        {formData.tax_calculation_enabled && (
                            <>
                                <Col md={formData.auto_calculate_tax ? 3 : 4}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-auto-tax"
                                        label="Auto Calculate Tax"
                                        checked={formData.auto_calculate_tax}
                                        onChange={(e) => handleInputChange('auto_calculate_tax', e.target.checked)}
                                    />
                                </Col>
                                {formData.auto_calculate_tax && (
                                    <Col md={3}>
                                        <Form.Check
                                            type="switch"
                                            id="edit-round-tax"
                                            label={
                                                <span className="d-inline-flex align-items-center gap-1">
                                                    Round Tax
                                                    <OverlayTrigger
                                                        placement="top"
                                                        overlay={
                                                            <Tooltip id="edit-round-tax-tooltip">
                                                                <div className="text-start">
                                                                    <strong>Tax Rounding Tiers:</strong>
                                                                    <ul className="mb-0 ps-3 mt-1" style={{ fontSize: '11px' }}>
                                                                        <li><strong>Tax under 100:</strong> Rounded to the nearest 50 (e.g. 24 becomes 0; 25 becomes 50; 75 becomes 100)</li>
                                                                        <li><strong>Tax between 100 and 999:</strong> Rounded to the nearest 100 (e.g. 149 becomes 100; 150 becomes 200; 250 becomes 300)</li>
                                                                        <li><strong>Tax of 1,000 or more:</strong> Rounded to the nearest 500 (e.g. 1,249 becomes 1,000; 1,250 becomes 1,500; 1,750 becomes 2,000)</li>
                                                                    </ul>
                                                                </div>
                                                            </Tooltip>
                                                        }
                                                    >
                                                        <span style={{ cursor: 'pointer' }}>
                                                            <IconifyIcon icon="solar:info-circle-broken" className="text-muted fs-14" />
                                                        </span>
                                                    </OverlayTrigger>
                                                </span>
                                            }
                                            checked={formData.round_tax}
                                            onChange={(e) => handleInputChange('round_tax', e.target.checked)}
                                        />
                                    </Col>
                                )}
                                <Col md={formData.auto_calculate_tax ? 3 : 4}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-auto-deductions"
                                        label="Auto Calculate Statutory Deductions"
                                        checked={formData.auto_calculate_statutory_deductions}
                                        onChange={(e) => handleInputChange('auto_calculate_statutory_deductions', e.target.checked)}
                                    />
                                </Col>
                            </>
                        )}

                        {formData.tax_calculation_enabled && formData.auto_calculate_tax && (
                            <>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Fiscal Year Start</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            value={formData.fiscal_start}
                                            onChange={(e) => handleInputChange('fiscal_start', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Fiscal Year End</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            value={formData.fiscal_end}
                                            onChange={(e) => handleInputChange('fiscal_end', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <UniversalSearchableDropdown
                                            label="Exemption Type"
                                            value={formData.exemption_type}
                                            onChange={(e) => handleInputChange('exemption_type', e.target.value)}
                                            options={Object.entries(exemptionOptions).map(([key, val]) => ({ value: key, label: val }))}
                                            showIcon={false}
                                            isClearable={false}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Exemption Amount</Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.exemption_amount}
                                            onChange={(e) => handleInputChange('exemption_amount', parseFloat(e.target.value) || 0)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Company Tax Percentage (%)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            value={formData.company_tax_percentage}
                                            onChange={(e) => handleInputChange('company_tax_percentage', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Rebate Percentage (%)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            value={formData.rebate_percentage}
                                            onChange={(e) => handleInputChange('rebate_percentage', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                            </>
                        )}
                    </Row>
                </Tab>

                <Tab eventKey="penalty" title="Late Penalty">
                    <Row className="g-3 mt-1">
                        <Col md={12}>
                            <Form.Check
                                type="switch"
                                id="edit-penalty-enabled"
                                label="Allow Late Penalty"
                                checked={formData.allow_late_penalty}
                                onChange={(e) => handleInputChange('allow_late_penalty', e.target.checked)}
                            />
                        </Col>

                        {formData.allow_late_penalty && (
                            <>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label>No. of days&apos; Salary to be deducted</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            value={formData.late_days_amount}
                                            onChange={(e) => handleInputChange('late_days_amount', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label>Late Days Threshold</Form.Label>
                                        <Form.Control
                                            type="number"
                                            value={formData.late_days_threshold}
                                            onChange={(e) => handleInputChange('late_days_threshold', parseInt(e.target.value) || 0)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label>Late Penalty Percentage (%)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            value={formData.late_penalty_percentage}
                                            onChange={(e) => handleInputChange('late_penalty_percentage', e.target.value)}
                                            required
                                        />
                                    </Form.Group>
                                </Col>
                            </>
                        )}
                    </Row>
                </Tab>
            </Tabs>
            <style dangerouslySetInnerHTML={{
                __html: `
                .tab-content {
                    padding: 0 !important;
                    margin: 0 !important;
                }
                .tab-pane {
                    padding: 0 !important;
                    margin: 0 !important;
                }
            `
            }} />
        </AppModal>
    );
};

export default EditPayrollSettingsModal;
