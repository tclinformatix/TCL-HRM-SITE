'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { issueApi } from '../../utils/riskApi';

export const projectIssueSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  description: z.string().optional().default(''),
  severity: z.string().optional().default('low'),
  priority: z.string().optional().default('medium'),
  status: z.string().optional().default('open'),
  due_date: z.string().optional().default(''),
});

export default function IssueModal({ show, onHide, projectCode, record, onSuccess }) {
  const isEdit = Boolean(record?.id);
  const [utilsData, setUtilsData] = useState(null);

  const severityOptions = useOpt(utilsData?.issue_levels);
  const priorityOptions = useOpt(utilsData?.priority);
  const statusOptions = useOpt(utilsData?.status);

  const form = useForm({
    resolver: zodResolver(projectIssueSchema),
    defaultValues: {
      title: '',
      description: '',
      severity: 'low',
      priority: 'medium',
      status: 'open',
      due_date: '',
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
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      title: record?.title || '',
      description: record?.description || '',
      severity: record?.severity || 'low',
      priority: record?.priority || 'medium',
      status: record?.status || 'open',
      due_date: record?.due_date || '',
    });
  }, [show, record, reset]);

  useEffect(() => {
    if (!show) return;
    issueApi
      .utils(projectCode)
      .then((u) => setUtilsData(u))
      .catch(() => {});
  }, [show, projectCode]);

  const onValidSubmit = async (data) => {
    try {
      const body = {
        title: data.title.trim(),
        description: data.description || '',
        severity: data.severity || 'low',
        priority: data.priority || 'medium',
        status: data.status || 'open',
        due_date: data.due_date || null,
      };
      if (isEdit) {
        await issueApi.update(record.id, body);
      } else {
        await issueApi.create({ level: 'project', project: projectCode, ...body });
      }
      showToast(`Issue ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save issue.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Issue' : 'New Issue'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Create'}
      submitting={isSubmitting}
    >
      <div className="mb-3">
        <RHFTextInput name="title" label="Title" required autoFocus />
      </div>
      <Row className="g-3">
        <Col md={6}>
          <RHFSearchableDropdown
            name="severity"
            label="Severity"
            options={severityOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="priority"
            label="Priority"
            options={priorityOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="status"
            label="Status"
            options={statusOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="due_date" label="Due Date" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
}
