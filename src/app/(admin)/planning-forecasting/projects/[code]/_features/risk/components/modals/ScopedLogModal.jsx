'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { assumptionApi, constraintApi } from '../../utils/riskApi';

export const assumptionSchema = z.object({
  statement: z.string().trim().min(1, 'Statement is required.'),
  validity: z.string().optional().default(''),
  impact_if_false: z.string().optional().default(''),
  status: z.string().optional().default(''),
});

export const constraintSchema = z.object({
  constraint_type: z.string().optional().default(''),
  description: z.string().trim().min(1, 'Description is required.'),
  severity: z.string().optional().default(''),
  status: z.string().optional().default(''),
});

export default function ScopedLogModal({ show, onHide, kind, projectCode, record, onSuccess }) {
  const isAssumption = kind === 'assumption';
  const isEdit = Boolean(record?.id);
  const [utilsData, setUtilsData] = useState(null);
  const [utilsLoading, setUtilsLoading] = useState(false);

  const resolver = useMemo(
    () => zodResolver(isAssumption ? assumptionSchema : constraintSchema),
    [isAssumption]
  );

  const form = useForm({
    resolver,
    defaultValues: isAssumption
      ? { statement: '', validity: '', impact_if_false: '', status: '' }
      : { constraint_type: '', description: '', severity: '', status: '' },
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
    const key = `${kind}:${record?.id || 'create'}`;
    if (initKeyRef.current !== key) {
      initKeyRef.current = key;
      if (isEdit) {
        reset(
          isAssumption
            ? {
                statement: record.statement || '',
                validity: record.validity || '',
                impact_if_false: record.impact_if_false || '',
                status: record.status || '',
              }
            : {
                constraint_type: record.constraint_type || '',
                description: record.description || '',
                severity: record.severity || '',
                status: record.status || '',
              }
        );
      } else {
        reset(
          isAssumption
            ? { statement: '', validity: '', impact_if_false: '', status: '' }
            : { constraint_type: '', description: '', severity: '', status: '' }
        );
      }
    }

    setUtilsLoading(true);
    const api = isAssumption ? assumptionApi : constraintApi;
    api
      .utils()
      .then((res) => {
        setUtilsData(res);
        if (!res) return;
        const cur = getValues();
        const statusDefault = res.status ? Object.keys(res.status)[0] : '';
        if (!cur.status && statusDefault) setValue('status', statusDefault);
        if (isAssumption) {
          const validityDefault = res.validity ? Object.keys(res.validity)[0] : '';
          if (!cur.validity && validityDefault) setValue('validity', validityDefault);
        } else {
          const typeObj = res.constraint_types || res.constraint_type;
          const sevObj = res.severity || res.severities;
          if (!cur.constraint_type && typeObj) setValue('constraint_type', Object.keys(typeObj)[0] || '');
          if (!cur.severity && sevObj) setValue('severity', Object.keys(sevObj)[0] || '');
        }
      })
      .catch(() => {})
      .finally(() => setUtilsLoading(false));
  }, [show, kind, isAssumption, isEdit, record, reset, getValues, setValue]);

  const validityOptions = useOpt(utilsData?.validity);
  const statusOptions = useOpt(utilsData?.status);
  const constraintTypeOptions = useOpt(utilsData?.constraint_types || utilsData?.constraint_type);
  const severityOptions = useOpt(utilsData?.severity || utilsData?.severities);

  const onValidSubmit = async (data) => {
    try {
      const api = isAssumption ? assumptionApi : constraintApi;
      const payload = isAssumption
        ? {
            level: 'project',
            project: projectCode,
            statement: data.statement.trim(),
            validity: data.validity || '',
            impact_if_false: data.impact_if_false?.trim() || '',
            status: data.status || '',
          }
        : {
            level: 'project',
            project: projectCode,
            constraint_type: data.constraint_type || '',
            description: data.description.trim(),
            severity: data.severity || '',
            status: data.status || '',
          };

      if (isEdit) {
        await api.update(record.id, payload);
        showToast(`${isAssumption ? 'Assumption' : 'Constraint'} updated.`, 'success');
      } else {
        await api.create(payload);
        showToast(`${isAssumption ? 'Assumption' : 'Constraint'} added.`, 'success');
      }
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={`${isEdit ? 'Edit' : 'Add'} ${isAssumption ? 'Assumption' : 'Constraint'}`}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Add'}
      submitting={isSubmitting}
      submitDisabled={utilsLoading}
    >
      {isAssumption ? (
        <Row className="g-3">
          <Col md={12}>
            <RHFTextarea name="statement" label="Statement" rows={2} required autoFocus />
          </Col>
          <Col md={6}>
            <RHFSearchableDropdown
              name="validity"
              label="Validity"
              options={validityOptions}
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
          <Col md={12}>
            <RHFTextarea name="impact_if_false" label="Impact if false" rows={2} />
          </Col>
        </Row>
      ) : (
        <Row className="g-3">
          <Col md={4}>
            <RHFSearchableDropdown
              name="constraint_type"
              label="Type"
              options={constraintTypeOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={4}>
            <RHFSearchableDropdown
              name="severity"
              label="Severity"
              options={severityOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={4}>
            <RHFSearchableDropdown
              name="status"
              label="Status"
              options={statusOptions}
              showIcon={false}
              hidePlaceholderOption
            />
          </Col>
          <Col md={12}>
            <RHFTextarea name="description" label="Description" rows={2} required autoFocus />
          </Col>
        </Row>
      )}
    </CrudModal>
  );
}
