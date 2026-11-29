'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';

import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { bonusRecordSchema } from '../config/form.config';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import BonusBreakdownCard from '../components/BonusBreakdownCard';

export default function CreateBonusRecordModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const [breakdown, setBreakdown] = useState(null);
  const [calculatingAmount, setCalculatingAmount] = useState(false);
  const calcRequestIdRef = useRef(0);
  const amountEditVersionRef = useRef(0);
  const isProgrammaticAmountRef = useRef(false);
  const prevSelectionKeyRef = useRef('');

  const defaultValues = useMemo(
    () => ({
      company: '',
      employee: '',
      bonus_type: '',
      pay_period: '',
      bonus_amount: '',
      bonus_date: new Date().toISOString().split('T')[0],
      remarks: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(bonusRecordSchema),
    defaultValues,
  });

  const { reset, setValue, watch } = form;
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
  const watchedBonusType = watch('bonus_type');
  const watchedBonusAmount = watch('bonus_amount');

  const setBonusAmountProgrammatically = useCallback(
    (value, options = {}) => {
      isProgrammaticAmountRef.current = true;
      try {
        setValue('bonus_amount', value, options);
      } finally {
        isProgrammaticAmountRef.current = false;
      }
    },
    [setValue]
  );

  // Track manual operator edits to bonus_amount so pending calculations never overwrite them
  useEffect(() => {
    const subscription = watch((_values, { name }) => {
      if (name === 'bonus_amount' && !isProgrammaticAmountRef.current) {
        amountEditVersionRef.current += 1;
      }
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      calcRequestIdRef.current += 1;
      amountEditVersionRef.current = 0;
      prevSelectionKeyRef.current = '';
      isProgrammaticAmountRef.current = true;
      try {
        reset(defaultValues);
      } finally {
        isProgrammaticAmountRef.current = false;
      }
      setBreakdown(null);
      setCalculatingAmount(false);
    }
  }, [show, reset, defaultValues]);

  // Auto-calculate bonus amount when employee and bonus_type are selected
  useEffect(() => {
    if (!show) {
      calcRequestIdRef.current += 1;
      setCalculatingAmount(false);
      return undefined;
    }

    const selectionKey = `${watchedEmployee || ''}|${watchedBonusType || ''}`;
    const selectionChanged = prevSelectionKeyRef.current !== selectionKey;
    prevSelectionKeyRef.current = selectionKey;

    if (selectionChanged) {
      setBreakdown(null);
      setBonusAmountProgrammatically('', { shouldValidate: false });
    }

    if (!watchedEmployee || !watchedBonusType) {
      calcRequestIdRef.current += 1;
      setBreakdown(null);
      setCalculatingAmount(false);
      return undefined;
    }

    const requestId = ++calcRequestIdRef.current;
    const editVersionAtStart = amountEditVersionRef.current;

    const triggerCalc = async () => {
      setCalculatingAmount(true);
      try {
        const res = await bonusRecordsApi.fetchBonusAmount(
          watchedEmployee,
          watchedBonusType
        );
        if (calcRequestIdRef.current !== requestId) return;

        setBreakdown(res || null);
        if (
          res &&
          res.calculated_amount !== undefined &&
          res.calculated_amount !== null &&
          amountEditVersionRef.current === editVersionAtStart
        ) {
          setBonusAmountProgrammatically(String(res.calculated_amount), {
            shouldValidate: true,
          });
        }
      } catch (err) {
        if (calcRequestIdRef.current !== requestId) return;
        setBreakdown(null);
        console.warn('Failed to calculate bonus amount:', err);
      } finally {
        if (calcRequestIdRef.current === requestId) {
          setCalculatingAmount(false);
        }
      }
    };

    triggerCalc();

    return () => {
      calcRequestIdRef.current += 1;
    };
  }, [show, watchedEmployee, watchedBonusType, setBonusAmountProgrammatically]);

  const handleSubmit = (values) => {
    const payload = {
      employee: String(values.employee || '').trim(),
      bonus_type: Number(values.bonus_type),
      pay_period: Number(values.pay_period),
      bonus_amount: String(values.bonus_amount).trim(),
      bonus_date: values.bonus_date,
      remarks: values.remarks ? String(values.remarks).trim() : '',
    };
    onSubmit?.(payload);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Bonus Record"
      titleIcon="solar:gift-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Record"
    >
      <Row className="g-3">
        {/* 1. Company Selection (autonomously loaded via RHFCompanyField) */}
        <RHFCompanyField
          name="company"
          label="Company"
          utilsApi={bonusRecordsApi.getUtils}
          required
          resetFieldsOnChange={['employee', 'bonus_type', 'pay_period', 'bonus_amount']}
          onValueChange={() => setBreakdown(null)}
        />

        {/* 2. Employee Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="employee"
            type="employee"
            label="Employee"
            placeholder={watchedCompany ? 'Select Employee...' : 'Select Company first'}
            utilsApi={bonusRecordsApi.getUtils}
            companyId={watchedCompany}
            required
            disabled={!watchedCompany}
          />
        </Col>

        {/* 3. Bonus Type Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="bonus_type"
            type="bonus_type"
            label="Bonus Type"
            placeholder={watchedCompany ? 'Select Bonus Type...' : 'Select Company first'}
            utilsApi={bonusRecordsApi.getUtils}
            companyId={watchedCompany}
            required
            disabled={!watchedCompany}
          />
        </Col>

        {/* Bonus Calculation Breakdown Card */}
        {(calculatingAmount || breakdown) && (
          <Col xs={12}>
            <BonusBreakdownCard
              data={breakdown}
              loading={calculatingAmount}
              enteredAmount={watchedBonusAmount}
              onUseAmount={(amount) =>
                setValue('bonus_amount', String(amount), { shouldValidate: true })
              }
            />
          </Col>
        )}

        {/* 4. Pay Period Dropdown */}
        <Col xs={12} md={6}>
          <RHFDropdown
            name="pay_period"
            type="pay_period"
            label="Pay Period"
            placeholder={watchedCompany ? 'Select Pay Period...' : 'Select Company first'}
            utilsApi={bonusRecordsApi.getUtils}
            companyId={watchedCompany}
            required
            disabled={!watchedCompany}
          />
        </Col>

        {/* 5. Awarded Bonus Amount */}
        <Col xs={12} md={6}>
          <RHFCurrencyInput
            name="bonus_amount"
            label="Awarded Bonus Amount"
            placeholder="0.00"
            required
          />
        </Col>

        {/* 6. Bonus Effective Date */}
        <Col xs={12} md={6}>
          <RHFDatePicker
            name="bonus_date"
            label="Bonus Date"
            required
          />
        </Col>

        {/* 7. Remarks */}
        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks / Notes"
            placeholder="Optional comments or notes regarding this bonus allocation..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
