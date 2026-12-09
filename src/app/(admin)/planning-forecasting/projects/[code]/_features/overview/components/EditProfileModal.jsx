'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { planningProfileApi } from '../utils/planningProfileApi';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const HEALTH_OPTIONS = [
  { value: 'green', label: 'Green — On Track' },
  { value: 'amber', label: 'Amber — At Risk' },
  { value: 'red', label: 'Red — Off Track' },
];

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const planningProfileSchema = z
  .object({
    priority: optStr,
    health: optStr,
    program: optStr,
    category: optStr,
    business_unit: optStr,
    planned_start: optStr,
    planned_end: optStr,
  })
  .superRefine((data, ctx) => {
    if (data.planned_start && data.planned_end && data.planned_end < data.planned_start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['planned_end'],
        message: 'Planned end cannot be before planned start.',
      });
    }
  });

const EditProfileModal = ({
  show,
  onHide,
  projectCode,
  profile = null,
  programOptions = [],
  categoryOptions = [],
  businessUnitOptions = [],
  priorityOptions = [],
  healthOptions = [],
  onSaved = () => {},
}) => {
  const activePriorityOptions = priorityOptions.length > 0 ? priorityOptions : PRIORITY_OPTIONS;
  const activeHealthOptions = healthOptions.length > 0 ? healthOptions : HEALTH_OPTIONS;

  const form = useForm({
    resolver: zodResolver(planningProfileSchema),
    defaultValues: {
      priority: '',
      health: '',
      program: '',
      category: '',
      business_unit: '',
      planned_start: '',
      planned_end: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = profile?.id ? `edit:${profile.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      priority: profile?.priority || '',
      health: profile?.health || '',
      program: profile?.program ? String(profile.program) : '',
      category: profile?.category ? String(profile.category) : '',
      business_unit: profile?.business_unit ? String(profile.business_unit) : '',
      planned_start: profile?.planned_start || '',
      planned_end: profile?.planned_end || '',
    });
  }, [show, profile, reset]);

  const onValidSubmit = async (data) => {
    try {
      const saved = await planningProfileApi.setProfile(projectCode, {
        priority: data.priority || null,
        health: data.health || null,
        program: data.program || null,
        category: data.category || null,
        business_unit: data.business_unit || null,
        planned_start: data.planned_start || null,
        planned_end: data.planned_end || null,
      });
      showToast('Planning profile saved.', 'success');
      onSaved(saved?.data || saved);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save profile.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title="Set Planning Profile"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Save Profile"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFSearchableDropdown
            name="priority"
            label="Priority"
            options={activePriorityOptions}
            placeholder="Select priority"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="health"
            label="Health (RAG)"
            options={activeHealthOptions}
            placeholder="Select health"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="program"
            label="Program"
            options={programOptions}
            placeholder="Select program"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="category"
            label="Category"
            options={categoryOptions}
            placeholder="Select category"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="business_unit"
            label="Business Unit"
            options={businessUnitOptions}
            placeholder="Select business unit"
            showIcon={false}
          />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="planned_start" label="Planned Start" />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="planned_end" label="Planned End" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default EditProfileModal;
