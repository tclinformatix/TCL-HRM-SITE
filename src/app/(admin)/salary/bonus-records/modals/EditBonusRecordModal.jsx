'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, InputGroup, Card, CardBody } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import BonusBreakdownCard from '../components/BonusBreakdownCard';

import { useSearchParams } from 'next/navigation';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

export default function EditBonusRecordModal({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) {
    const [formData, setFormData] = useState({
        bonus_type: '',
        pay_period: '',
        bonus_amount: '',
        bonus_date: '',
        remarks: '',
    });
    const [validated, setValidated] = useState(false);
    const [clientErrors, setClientErrors] = useState({});
    const [breakdown, setBreakdown] = useState(null);
    const [calculatingAmount, setCalculatingAmount] = useState(false);

    const searchParams = useSearchParams();

    // Resolve company ID: URL query parameter takes top priority, followed by record properties
    const companyId = useMemo(() => {
        const urlCompanyId = searchParams?.get('company_id') || searchParams?.get('companyId');
        if (urlCompanyId) return urlCompanyId;

        return (
            record?.company_id ||
            (typeof record?.company === 'object' ? record?.company?.id : record?.company) ||
            record?.employee_details?.company_id ||
            (typeof record?.employee_details?.company === 'object' ? record?.employee_details?.company?.id : record?.employee_details?.company) ||
            record?.bonus_type_details?.company ||
            record?.pay_period_details?.company ||
            ''
        );
    }, [searchParams, record]);

    // Format current record's existing options as immediate fallbacks
    const currentBonusTypeOption = useMemo(() => {
        const bt = record?.bonus_type_details;
        if (!bt) return null;
        return {
            value: String(bt.id || record.bonus_type || ''),
            label: `${bt.bonus_name} (${bt.bonus_code})`,
        };
    }, [record]);

    const currentPayPeriodOption = useMemo(() => {
        const pp = record?.pay_period_details;
        if (!pp) return null;
        return {
            value: String(pp.id || record.pay_period || ''),
            label: pp.period_name || '',
        };
    }, [record]);

    // Declarative dependency dropdowns with server-side pagination & searching
    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        bonusRecordsApi.getUtils,
        useMemo(
            () => ({
                company: {
                    value: companyId,
                    queryParamKey: 'company_id',
                },
                bonus_type: {
                    value: formData.bonus_type,
                    dependsOn: 'company',
                    apiKey: 'bonus_type',
                    queryParamKey: 'bonus_type_id',
                    responseKey: 'bonus_type',
                    searchParam: 'bonus_type_search',
                    pageParam: 'bonus_types_page',
                    label: 'Bonus Type',
                    valueKey: 'id',
                    labelKey: (item) => `${item.bonus_name} (${item.bonus_code})`,
                },
                pay_period: {
                    value: formData.pay_period,
                    dependsOn: 'company',
                    apiKey: 'pay_period',
                    queryParamKey: 'pay_period_id',
                    responseKey: 'payperiods',
                    searchParam: 'pay_period_search',
                    pageParam: 'payperiods_page',
                    label: 'Pay Period',
                    valueKey: 'id',
                    labelKey: 'period_name',
                },
            }),
            [companyId, formData.bonus_type, formData.pay_period]
        ),
        { syncUrl: false }
    );

    const bonusTypeField = fields.find((f) => f.queryParamKey === 'bonus_type_id');
    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // Combine fetched options with current record initial options so selected option is never missing
    const bonusTypeOptions = useMemo(() => {
        const list = bonusTypeField?.options || [];
        if (currentBonusTypeOption && !list.some((o) => String(o.value) === String(currentBonusTypeOption.value))) {
            return [currentBonusTypeOption, ...list];
        }
        return list;
    }, [bonusTypeField?.options, currentBonusTypeOption]);

    const payPeriodOptions = useMemo(() => {
        const list = payPeriodField?.options || [];
        if (currentPayPeriodOption && !list.some((o) => String(o.value) === String(currentPayPeriodOption.value))) {
            return [currentPayPeriodOption, ...list];
        }
        return list;
    }, [payPeriodField?.options, currentPayPeriodOption]);

    useEffect(() => {
        if (show && record) {
            handleClearFilters();
            setFormData({
                bonus_type: String(record.bonus_type || record.bonus_type_details?.id || ''),
                pay_period: String(record.pay_period || record.pay_period_details?.id || ''),
                bonus_amount: record.bonus_amount !== undefined && record.bonus_amount !== null ? String(record.bonus_amount) : '',
                bonus_date: record.bonus_date ? String(record.bonus_date).split('T')[0] : '',
                remarks: record.remarks || '',
            });
            setValidated(false);
            setClientErrors({});
        }
    }, [show, record, handleClearFilters]);

    const breakdownEmployeeId = record?.employee_details?.employee_id || record?.employee || '';

    // Show how the selected bonus type works out for this employee. The saved amount is left as is.
    useEffect(() => {
        if (!show || !breakdownEmployeeId || !formData.bonus_type) {
            setBreakdown(null);
            return undefined;
        }
        let isMounted = true;
        setCalculatingAmount(true);
        bonusRecordsApi
            .fetchBonusAmount(breakdownEmployeeId, formData.bonus_type)
            .then((res) => {
                if (isMounted) setBreakdown(res || null);
            })
            .catch((err) => {
                if (isMounted) setBreakdown(null);
                console.warn('Failed to calculate bonus amount:', err);
            })
            .finally(() => {
                if (isMounted) setCalculatingAmount(false);
            });
        return () => {
            isMounted = false;
        };
    }, [show, breakdownEmployeeId, formData.bonus_type]);

    const handleChange = (field, rawValue) => {
        let value = rawValue;
        if (rawValue && typeof rawValue === 'object') {
            if (rawValue.target !== undefined) {
                value = rawValue.target.value;
            } else if (rawValue.value !== undefined) {
                value = rawValue.value;
            }
        }
        setFormData((prev) => ({ ...prev, [field]: value }));

        if (clientErrors[field]) {
            setClientErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.bonus_type) {
            errors.bonus_type = 'Bonus Type is required.';
        }
        if (!formData.pay_period) {
            errors.pay_period = 'Pay Period is required.';
        }
        if (!formData.bonus_amount || isNaN(Number(formData.bonus_amount)) || Number(formData.bonus_amount) < 0) {
            errors.bonus_amount = 'Please enter a valid bonus amount (>= 0).';
        }
        if (!formData.bonus_date) {
            errors.bonus_date = 'Bonus Date is required.';
        }

        setClientErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!validateForm()) {
            return;
        }

        const id = record?.id || record?.pk;
        onSubmit(id, {
            bonus_type: Number(formData.bonus_type),
            pay_period: Number(formData.pay_period),
            bonus_amount: formData.bonus_amount,
            bonus_date: formData.bonus_date,
            remarks: formData.remarks?.trim() || '',
        });
    };

    const employee = record?.employee_details || {};
    const employeeName = employee.employee_full_name || record?.employee_full_name || 'Employee';
    const employeeId = employee.employee_id || record?.employee || '—';
    const dept = employee.department || '—';
    const desig = employee.designation || '—';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Bonus Record"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form noValidate validated={validated} onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Employee Profile Preview (Read-Only) */}
                    <Col md={12}>
                        <Card className="border bg-light shadow-none mb-2">
                            <CardBody className="p-3">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-sm rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center flex-shrink-0">
                                        <IconifyIcon icon="solar:user-bold" className="fs-20" />
                                    </div>
                                    <div className="flex-grow-1">
                                        <h6 className="mb-0 text-dark fw-bold">{employeeName}</h6>
                                        <div className="text-muted fs-12 mt-1 font-monospace">
                                            ID: <strong>{employeeId}</strong> • {dept} • {desig}
                                        </div>
                                    </div>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>

                    {/* Bonus Type */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Bonus Type <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={bonusTypeOptions}
                                fetchOptions={bonusTypeField?.fetchOptions}
                                hasMore={bonusTypeField?.hasMore}
                                nextUrl={bonusTypeField?.nextUrl}
                                value={formData.bonus_type}
                                onChange={(val) => handleChange('bonus_type', val)}
                                placeholder="Select bonus type..."
                                isClearable={false}
                                showIcon={false}
                                isInvalid={Boolean(clientErrors.bonus_type)}
                            />
                            {clientErrors.bonus_type && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.bonus_type}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Pay Period */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Pay Period <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={payPeriodOptions}
                                fetchOptions={payPeriodField?.fetchOptions}
                                hasMore={payPeriodField?.hasMore}
                                nextUrl={payPeriodField?.nextUrl}
                                value={formData.pay_period}
                                onChange={(val) => handleChange('pay_period', val)}
                                placeholder="Select pay period..."
                                isClearable={false}
                                showIcon={false}
                                isInvalid={Boolean(clientErrors.pay_period)}
                            />
                            {clientErrors.pay_period && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.pay_period}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Bonus Amount */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Bonus Amount <span className="text-danger">*</span>
                            </Form.Label>
                            <InputGroup>
                                <InputGroup.Text className="bg-light text-muted fw-bold">৳</InputGroup.Text>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={formData.bonus_amount}
                                    onChange={(e) => handleChange('bonus_amount', e.target.value)}
                                    isInvalid={Boolean(clientErrors.bonus_amount)}
                                    className="font-monospace fw-semibold"
                                    required
                                />
                                {clientErrors.bonus_amount && (
                                    <Form.Control.Feedback type="invalid">
                                        {clientErrors.bonus_amount}
                                    </Form.Control.Feedback>
                                )}
                            </InputGroup>
                        </Form.Group>
                    </Col>

                    {/* Bonus Date */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark mb-1">
                                Bonus Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.bonus_date}
                                onChange={(e) => handleChange('bonus_date', e.target.value)}
                                required
                            />
                            {clientErrors.bonus_date && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.bonus_date}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Bonus Breakdown */}
                    {(calculatingAmount || breakdown) && (
                        <Col md={12}>
                            <BonusBreakdownCard
                                data={breakdown}
                                loading={calculatingAmount}
                                enteredAmount={formData.bonus_amount}
                                onUseAmount={(amount) => handleChange('bonus_amount', amount)}
                            />
                        </Col>
                    )}

                    {/* Remarks */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Remarks / Notes <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={formData.remarks}
                                onChange={(e) => handleChange('remarks', e.target.value)}
                                placeholder="Add any special remarks, justifications, or notes..."
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
}
