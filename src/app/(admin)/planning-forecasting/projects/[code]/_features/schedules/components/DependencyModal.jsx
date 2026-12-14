'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { dependencyApi } from '../utils/schedulesApi';

const reqId = (msg) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, msg);

export const dependencySchema = z
  .object({
    predecessor: reqId('Pick a predecessor task.'),
    successor: reqId('Pick a successor task.'),
    dependency_type: z.string().optional().default('FS'),
    lag_days: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v).trim())),
  })
  .superRefine((data, ctx) => {
    if (data.predecessor && data.successor && data.predecessor === data.successor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['successor'],
        message: 'A task cannot depend on itself.',
      });
    }
  });

const EMPTY = { predecessor: '', successor: '', dependency_type: 'FS', lag_days: '' };

const DependencyModal = ({ show, onHide, taskOptions = [], depTypeOptions = [], onSuccess }) => {
  const form = useForm({
    resolver: zodResolver(dependencySchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    reset(EMPTY);
  }, [show, reset]);

  const onValidSubmit = async (data) => {
    try {
      await dependencyApi.create({
        predecessor: data.predecessor,
        successor: data.successor,
        dependency_type: data.dependency_type || 'FS',
        lag_days: data.lag_days === '' ? 0 : Number(data.lag_days),
      });
      showToast('Dependency added.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to add dependency.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Add Dependency"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Add Dependency"
      submitting={isSubmitting}
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="predecessor"
          label="Predecessor"
          options={taskOptions}
          placeholder="Select task"
          required
          showIcon={false}
        />
      </div>
      <Row className="g-3">
        <Col md={6}>
          <RHFSearchableDropdown
            name="dependency_type"
            label="Type"
            options={depTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="lag_days" label="Lag (days)" />
        </Col>
      </Row>
      <div className="mt-3">
        <RHFSearchableDropdown
          name="successor"
          label="Successor"
          options={taskOptions}
          placeholder="Select task"
          required
          showIcon={false}
        />
      </div>
    </CrudModal>
  );
};

export default DependencyModal;
