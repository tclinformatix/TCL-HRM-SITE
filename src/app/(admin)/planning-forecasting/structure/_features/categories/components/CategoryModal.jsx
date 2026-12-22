'use client';

import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row } from 'react-bootstrap';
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
import { categoryApi } from '../../../utils/structureApi';

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  parent_category: z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default(''),
  description: z.string().optional().default(''),
  is_active: z.boolean().default(true),
});

const EMPTY = {
  name: '',
  parent_category: '',
  description: '',
  is_active: true,
};

const CategoryModal = ({ show, onHide, record = null, onSuccess = () => {} }) => {
  const isEdit = Boolean(record);
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: EMPTY,
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      name: record?.name || '',
      parent_category: record?.parent_category ? String(record.parent_category) : '',
      description: record?.description || '',
      is_active: record?.is_active ?? true,
    });
  }, [show, record, reset]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const body = {
        name: values.name.trim(),
        parent_category: values.parent_category || null,
        description: values.description?.trim() || null,
        is_active: Boolean(values.is_active),
      };
      const res = isEdit
        ? await categoryApi.update(record.id, body)
        : await categoryApi.create({
            company: companyId,
            ...body,
          });
      showToast(`Category ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess(res?.data || res);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to save category.',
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
      submitLabel={isEdit ? 'Save Changes' : 'Create Category'}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:widget-broken" className="fs-20" />
          {isEdit ? 'Edit Category' : 'Create Category'}
        </span>
      }
    >
      <Row className="g-3">
        {isEdit && record?.code && (
          <Col md={12}>
            <Form.Label className="fs-13 fw-semibold">Category Code</Form.Label>
            <Form.Control value={record.code} disabled readOnly className="font-monospace bg-light" />
          </Col>
        )}

        <Col md={12}>
          <RHFTextInput
            name="name"
            label="Name"
            placeholder="e.g. Bridges & Roads"
            autoFocus
            required
          />
        </Col>

        <Col md={12}>
          <Controller
            control={form.control}
            name="parent_category"
            render={({ field }) => (
              <GlobalDropdown
                type="project_category"
                utilsApi={categoryApi.utils}
                apiKey="project_category"
                responseKey="project_categories"
                searchParam="project_category_search"
                pageParam="project_categories_page"
                requiresCompany
                companyId={companyId}
                enabled={show}
                value={field.value}
                label="Parent Category"
                onChange={(e) => field.onChange(readEventValue(e))}
                initialLabel={
                  record?.parent_name ||
                  (record?.parent_category ? `Parent Category (ID: ${record.parent_category})` : '')
                }
                placeholder="None (top-level category)"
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
            placeholder="Add contextual details for this category..."
          />
        </Col>

        <Col md={12} className="pt-1">
          <RHFSwitch name="is_active" label="Mark this Category as Active" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default CategoryModal;
