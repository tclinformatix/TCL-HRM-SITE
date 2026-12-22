'use client';

import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  GlobalDropdown,
  IconifyIcon,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  handleFormError,
  readEventValue,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { templateApi } from '../../../utils/structureApi';

export const templateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  template_type: z.string().default('wbs'),
  category: z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default(''),
  description: z.string().optional().default(''),
  is_active: z.boolean().default(true),
});

const EMPTY = {
  name: '',
  template_type: 'wbs',
  category: '',
  description: '',
  is_active: true,
};

const TemplateModal = ({ show, onHide, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record);
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(templateSchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      name: record?.name || '',
      template_type: record?.template_type || 'wbs',
      category: record?.category ? String(record.category) : '',
      description: record?.description || '',
      is_active: record?.is_active ?? true,
    });
  }, [show, record, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const body = {
        name: values.name.trim(),
        template_type: values.template_type,
        category: values.category || null,
        description: values.description?.trim() || null,
        is_active: Boolean(values.is_active),
      };
      const res = isEdit
        ? await templateApi.update(record.id, body)
        : await templateApi.create({
            company: companyId,
            ...body,
          });
      showToast(`Template ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess(res?.data || res);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to save template.',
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
      submitLabel={isEdit ? 'Save Changes' : 'Create Template'}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:copy-broken" className="fs-20" />
          {isEdit ? 'Edit Template' : 'Create Template'}
        </span>
      }
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            name="name"
            label="Name"
            placeholder="e.g. PF-SEED Standard Civil WBS"
            autoFocus
            required
          />
        </Col>

        <Col md={6}>
          <Controller
            control={form.control}
            name="template_type"
            render={({ field }) => (
              <GlobalDropdown
                type="template_type"
                utilsApi={templateApi.utils}
                responseKey="template_type"
                isStatic
                enabled={show}
                value={field.value}
                label="Template Type"
                onChange={(e) => field.onChange(readEventValue(e))}
                hidePlaceholderOption
                isClearable={false}
                disabled={submitting}
              />
            )}
          />
        </Col>

        <Col md={6}>
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <GlobalDropdown
                type="project_category"
                utilsApi={templateApi.utils}
                apiKey="category"
                responseKey="project_categories"
                searchParam="category_search"
                pageParam="categories_page"
                requiresCompany
                companyId={companyId}
                enabled={show}
                value={field.value}
                label="Category"
                onChange={(e) => field.onChange(readEventValue(e))}
                initialLabel={
                  record?.category_name ||
                  (record?.category ? `Category (ID: ${record.category})` : '')
                }
                placeholder="Select category (optional)"
                valueKey="id"
                labelKey={(c) => (c?.code ? `${c.name} (${c.code})` : c?.name || '')}
                disabled={submitting}
              />
            )}
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={2}
            placeholder="Briefly describe the template's purpose and usage scope..."
          />
        </Col>

        <Col md={12} className="pt-1">
          <RHFSwitch name="is_active" label="Mark this Template as Active" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default TemplateModal;
