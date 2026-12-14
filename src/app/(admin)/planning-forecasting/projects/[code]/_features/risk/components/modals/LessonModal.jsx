'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { lessonApi } from '../../utils/riskApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const lessonLearnedSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  source_type: z.string().optional().default('risk'),
  source_ref: z.string().optional().default(''),
  category: optStr,
  what_happened: z.string().optional().default(''),
  what_went_well: z.string().optional().default(''),
  what_to_improve: z.string().optional().default(''),
  recommendation: z.string().optional().default(''),
  tags: z.string().optional().default(''),
  visibility: z.string().optional().default('company'),
});

export default function LessonModal({
  show,
  onHide,
  projectCode,
  record,
  onSuccess,
  utilsData: propUtilsData,
}) {
  const isEdit = Boolean(record?.id);
  const [utilsData, setUtilsData] = useState(null);
  const [utilsLoading, setUtilsLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(lessonLearnedSchema),
    defaultValues: {
      source_type: 'risk',
      source_ref: '',
      category: '',
      title: '',
      what_happened: '',
      what_went_well: '',
      what_to_improve: '',
      recommendation: '',
      tags: '',
      visibility: 'company',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    getValues,
    setValue,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      setUtilsData(null);
      return;
    }

    const applyDefaultsFromUtils = (u) => {
      if (!u) return;
      const cur = getValues();
      if (!cur.source_type && u.source_type) {
        setValue('source_type', Object.keys(u.source_type)[0] || 'risk');
      }
      if (!cur.visibility && u.visibility) {
        setValue('visibility', Object.keys(u.visibility)[0] || 'company');
      }
      if (!cur.category && Array.isArray(u.risk_categories) && u.risk_categories.length > 0) {
        setValue('category', String(u.risk_categories[0].id));
      }
    };

    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initKeyRef.current !== key) {
      initKeyRef.current = key;
      if (isEdit) {
        reset({
          source_type: record.source_type || 'risk',
          source_ref: record.source_ref || '',
          category: record.category ? String(record.category) : '',
          title: record.title || '',
          what_happened: record.what_happened || '',
          what_went_well: record.what_went_well || '',
          what_to_improve: record.what_to_improve || '',
          recommendation: record.recommendation || '',
          tags: Array.isArray(record.tags) ? record.tags.join(', ') : record.tags || '',
          visibility: record.visibility || 'company',
        });
      } else {
        reset({
          source_type: 'risk',
          source_ref: '',
          category: '',
          title: '',
          what_happened: '',
          what_went_well: '',
          what_to_improve: '',
          recommendation: '',
          tags: '',
          visibility: 'company',
        });
      }
    }

    if (propUtilsData) {
      setUtilsData(propUtilsData);
      applyDefaultsFromUtils(propUtilsData);
    } else {
      setUtilsLoading(true);
      lessonApi
        .utils(projectCode)
        .then((res) => {
          setUtilsData(res);
          applyDefaultsFromUtils(res);
        })
        .catch(() => {})
        .finally(() => setUtilsLoading(false));
    }
  }, [show, isEdit, record, projectCode, propUtilsData, reset, getValues, setValue]);

  const sourceTypeOptions = useOpt(utilsData?.source_type);
  const visibilityOptions = useOpt(utilsData?.visibility);
  const categoryOptions = useOpt(utilsData?.risk_categories, 'id', 'name');

  const onValidSubmit = async (data) => {
    try {
      const parsedTags = data.tags
        ? data.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [];
      const payload = {
        project: projectCode,
        source_type: data.source_type || 'risk',
        source_ref: data.source_ref?.trim() || null,
        category: data.category || null,
        title: data.title.trim(),
        what_happened: data.what_happened?.trim() || null,
        what_went_well: data.what_went_well?.trim() || null,
        what_to_improve: data.what_to_improve?.trim() || null,
        recommendation: data.recommendation?.trim() || null,
        tags: parsedTags,
        visibility: data.visibility || 'company',
      };
      if (isEdit) {
        await lessonApi.update(record.id, payload);
        showToast('Lesson updated.', 'success');
      } else {
        await lessonApi.create(payload);
        showToast('Lesson captured.', 'success');
      }
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save lesson.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Lesson' : 'Capture Lesson'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Save"
      submitting={isSubmitting}
      submitDisabled={utilsLoading}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            name="title"
            label="Title"
            placeholder="e.g. Vendor lead-time buffers save schedule"
            required
            autoFocus
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="source_type"
            label="Source Type"
            options={sourceTypeOptions}
            showIcon={false}
            hidePlaceholderOption
            loading={utilsLoading}
          />
        </Col>
        <Col md={4}>
          <RHFTextInput name="source_ref" label="Source Ref" placeholder="e.g. RISK-0007" />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="category"
            label="Category"
            options={categoryOptions}
            showIcon={false}
            loading={utilsLoading}
            placeholder="Select category"
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="what_happened"
            label="What happened"
            rows={2}
            placeholder="Describe what occurred..."
          />
        </Col>
        <Col md={6}>
          <RHFTextarea
            name="what_went_well"
            label="What went well"
            rows={2}
            placeholder="Describe positive aspects..."
          />
        </Col>
        <Col md={6}>
          <RHFTextarea
            name="what_to_improve"
            label="What to improve"
            rows={2}
            placeholder="Describe areas for improvement..."
          />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="recommendation"
            label="Recommendation"
            rows={2}
            placeholder="Enter actions recommended for future projects..."
          />
        </Col>
        <Col md={8}>
          <RHFTextInput
            name="tags"
            label="Tags"
            placeholder="e.g. procurement, schedule (comma-separated)"
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="visibility"
            label="Visibility"
            options={visibilityOptions}
            showIcon={false}
            hidePlaceholderOption
            loading={utilsLoading}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
