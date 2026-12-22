'use client';

import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  GlobalDropdown,
  IconifyIcon,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import { templateApi } from '../../../utils/structureApi';

const optionalNumberField = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional();

export const templateItemSchema = z.object({
  name: z.string().trim().min(1, 'Item name is required'),
  item_type: z.string().default('activity'),
  parent_item: z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default(''),
  wbs_code: z.string().optional().default(''),
  default_duration_days: optionalNumberField,
  default_offset_days: optionalNumberField,
  sort_order: optionalNumberField,
  default_role: z.string().optional().default(''),
});

const EMPTY = {
  name: '',
  item_type: 'activity',
  parent_item: '',
  wbs_code: '',
  default_duration_days: 1,
  default_offset_days: 0,
  sort_order: 0,
  default_role: '',
};

const toNullableNumber = (val, fallback = null) =>
  val === '' || val === null || val === undefined ? fallback : Number(val);

const TemplateItemModal = ({
  show,
  onHide,
  templateId,
  itemOptions = [],
  onSuccess = () => {},
}) => {
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(templateItemSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset(EMPTY);
  }, [show, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const body = {
        name: values.name.trim(),
        item_type: values.item_type,
        parent_item: values.parent_item || null,
        wbs_code: values.wbs_code?.trim() || null,
        default_duration_days: toNullableNumber(values.default_duration_days, null),
        default_offset_days: toNullableNumber(values.default_offset_days, null),
        sort_order: toNullableNumber(values.sort_order, 0),
        default_role: values.default_role?.trim() || null,
      };
      await templateApi.addItem(templateId, body);
      showToast('Template Item added successfully.', 'success');
      onSuccess();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to add item.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="md"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Add Item"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:add-square-broken" className="fs-20" />
          Add Template Item
        </span>
      }
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            name="name"
            label="Name"
            placeholder="e.g. Excavation and Grading"
            autoFocus
            required
          />
        </Col>

        <Col md={6}>
          <Controller
            control={form.control}
            name="item_type"
            render={({ field }) => (
              <GlobalDropdown
                type="item_type"
                utilsApi={templateApi.utils}
                responseKey="item_type"
                isStatic
                enabled={show}
                value={field.value}
                label="Item Type"
                onChange={(e) => field.onChange(readEventValue(e))}
                hidePlaceholderOption
                isClearable={false}
                disabled={submitting}
              />
            )}
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="parent_item"
            label="Parent Item"
            options={itemOptions}
            placeholder="None (top-level)"
            showIcon={false}
          />
        </Col>

        <Col md={4}>
          <RHFNumberInput name="default_duration_days" label="Duration (days)" />
        </Col>

        <Col md={4}>
          <RHFNumberInput name="default_offset_days" label="Offset (days)" />
        </Col>

        <Col md={4}>
          <RHFNumberInput name="sort_order" label="Sort Order" />
        </Col>

        <Col md={6}>
          <RHFTextInput name="wbs_code" label="WBS Code" placeholder="e.g. 1.1" />
        </Col>

        <Col md={6}>
          <RHFTextInput name="default_role" label="Default Role" placeholder="e.g. Project Manager" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default TemplateItemModal;
