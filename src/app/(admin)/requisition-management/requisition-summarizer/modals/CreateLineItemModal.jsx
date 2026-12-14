'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { summarizerApi } from '../utils/summarizerApi';
import { unwrapMetadataPage } from '../../requisition-list/utils/requisitionApi';

const reqId = (msg) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, msg);

export const createLineItemSchema = z.object({
  project: reqId('Project is required.'),
  requisition: reqId('Requisition is required.'),
  requisition_line: reqId('Requisition line is required.'),
  header_type: reqId('Header type is required.'),
  paid: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) >= 0,
      'Enter a non-negative paid amount.'
    ),
  remarks: z.string().optional().default(''),
});

const EMPTY = {
  project: '',
  requisition: '',
  requisition_line: '',
  header_type: '',
  paid: '0',
  remarks: '',
};

export default function CreateLineItemModal({
  show,
  onHide,
  onSave,
  companyId,
  headerTypeChoices = {},
}) {
  const form = useForm({
    resolver: zodResolver(createLineItemSchema),
    defaultValues: EMPTY,
    mode: 'onChange',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const selectedProject = useWatch({ control, name: 'project' }) || '';
  const selectedRequisition = useWatch({ control, name: 'requisition' }) || '';
  const selectedLine = useWatch({ control, name: 'requisition_line' }) || '';
  const headerType = useWatch({ control, name: 'header_type' }) || '';
  const paidAmount = useWatch({ control, name: 'paid' }) ?? '';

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

  // Reset cascading children when parent changes
  const prevProjectRef = useRef('');
  useEffect(() => {
    if (prevProjectRef.current && prevProjectRef.current !== selectedProject) {
      setValue('requisition', '');
      setValue('requisition_line', '');
    }
    prevProjectRef.current = selectedProject;
  }, [selectedProject, setValue]);

  const prevReqRef = useRef('');
  useEffect(() => {
    if (prevReqRef.current && prevReqRef.current !== selectedRequisition) {
      setValue('requisition_line', '');
    }
    prevReqRef.current = selectedRequisition;
  }, [selectedRequisition, setValue]);

  const { data: projects = [], isFetching: loadingProjects } = useQuery({
    queryKey: ['summarizer-line-projects', companyId],
    queryFn: async () => {
      const data = await summarizerApi.getLineItemUtils({
        company_id: companyId,
        projects: 'true',
      });
      return unwrapMetadataPage(data?.projects);
    },
    enabled: Boolean(show && companyId),
  });

  const { data: requisitions = [], isFetching: loadingRequisitions } = useQuery({
    queryKey: ['summarizer-line-reqs', companyId, selectedProject],
    queryFn: async () => {
      const data = await summarizerApi.getLineItemUtils({
        company_id: companyId,
        project_code: selectedProject,
        requisitions: 'true',
      });
      return unwrapMetadataPage(data?.requisitions);
    },
    enabled: Boolean(show && companyId && selectedProject),
  });

  const { data: requisitionLines = [], isFetching: loadingLines } = useQuery({
    queryKey: ['summarizer-line-items', companyId, selectedProject, selectedRequisition],
    queryFn: async () => {
      const data = await summarizerApi.getLineItemUtils({
        company_id: companyId,
        project_code: selectedProject,
        requisition_id: selectedRequisition,
        requisition_lines: 'true',
      });
      return data?.requisition_lines || [];
    },
    enabled: Boolean(show && companyId && selectedProject && selectedRequisition),
  });

  const matchedLine = useMemo(
    () => requisitionLines.find((l) => String(l.id) === String(selectedLine)),
    [requisitionLines, selectedLine]
  );

  const lineAmount = matchedLine?.amount != null ? String(matchedLine.amount) : '';
  const exceedsLineAmount =
    paidAmount !== '' &&
    lineAmount !== '' &&
    !Number.isNaN(Number(paidAmount)) &&
    !Number.isNaN(Number(lineAmount)) &&
    Number(paidAmount) > Number(lineAmount);

  const projectOptions = useMemo(
    () =>
      projects.map((p) => ({
        label: `${p.project_name} (${p.project_code})`,
        value: String(p.project_code),
      })),
    [projects]
  );

  const requisitionOptions = useMemo(
    () =>
      requisitions.map((r) => ({
        label: r.requisition_no,
        value: String(r.id),
      })),
    [requisitions]
  );

  const lineOptions = useMemo(
    () =>
      requisitionLines.map((l) => ({
        label: `Line No: ${l.line_no} - ${l.requisition_item || ''}`.trim(),
        value: String(l.id),
      })),
    [requisitionLines]
  );

  const headerTypeOptions = useMemo(
    () =>
      Object.entries(headerTypeChoices || {}).map(([key, label]) => ({
        label,
        value: key,
      })),
    [headerTypeChoices]
  );

  const onValidSubmit = async (data) => {
    const numericPaid = parseFloat(data.paid);
    const numericLineAmount = parseFloat(lineAmount || '0');
    if (lineAmount !== '' && !Number.isNaN(numericLineAmount) && numericPaid > numericLineAmount) {
      form.setError('paid', {
        type: 'manual',
        message: 'Paid amount cannot be greater than line amount',
      });
      return;
    }

    try {
      await summarizerApi.createLineItem({
        header_type: data.header_type,
        requisition_line: data.requisition_line,
        paid: numericPaid,
        remarks: (data.remarks || '').trim(),
      });
      showToast('Daily site requisition added.', 'success');
      onSave?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: 'Failed to create requisition line summary',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title="Add Daily Site Requisition"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Save Requisition"
      submitting={isSubmitting}
      submitDisabled={exceedsLineAmount || !selectedLine || !headerType}
    >
      <Row className="g-3">
        <Col md={6}>
          <div className="position-relative">
            <RHFSearchableDropdown
              name="project"
              label="Project"
              options={projectOptions}
              disabled={loadingProjects || isSubmitting}
              placeholder="Choose Project..."
              showIcon={false}
              compact
              required
            />
            {loadingProjects && (
              <Spinner
                animation="border"
                size="sm"
                className="position-absolute end-0 top-50 translate-middle-y me-4 mt-2 text-muted"
              />
            )}
          </div>
        </Col>

        <Col md={6}>
          <div className="position-relative">
            <RHFSearchableDropdown
              name="requisition"
              label="Requisition Number"
              options={requisitionOptions}
              disabled={!selectedProject || loadingRequisitions || isSubmitting}
              placeholder={
                !selectedProject
                  ? 'Select project first...'
                  : 'Choose Requisition...'
              }
              showIcon={false}
              compact
              required
            />
            {loadingRequisitions && (
              <Spinner
                animation="border"
                size="sm"
                className="position-absolute end-0 top-50 translate-middle-y me-4 mt-2 text-muted"
              />
            )}
          </div>
        </Col>

        <Col md={6}>
          <div className="position-relative">
            <RHFSearchableDropdown
              name="requisition_line"
              label="Line No / Item"
              options={lineOptions}
              disabled={!selectedRequisition || loadingLines || isSubmitting}
              placeholder={
                !selectedRequisition
                  ? 'Select requisition first...'
                  : 'Choose Requisition Line...'
              }
              showIcon={false}
              compact
              required
            />
            {loadingLines && (
              <Spinner
                animation="border"
                size="sm"
                className="position-absolute end-0 top-50 translate-middle-y me-4 mt-2 text-muted"
              />
            )}
          </div>
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="header_type"
            label="Header Type"
            options={headerTypeOptions}
            disabled={isSubmitting}
            placeholder="Choose Header Type..."
            showIcon={false}
            compact
            required
          />
        </Col>

        <Col md={6}>
          <Form.Group controlId="lineAmountInput">
            <Form.Label className="small fw-semibold text-muted">
              Line Amount (৳)
            </Form.Label>
            <Form.Control
              type="text"
              value={lineAmount}
              disabled
              placeholder="Line amount"
            />
          </Form.Group>
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="paid"
            label="Paid Amount (৳)"
            step="0.01"
            min="0"
            placeholder="Enter paid amount"
            required
          />
          {exceedsLineAmount && (
            <div className="form-text text-danger">
              Paid amount cannot be greater than line amount
            </div>
          )}
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter remarks (optional)"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
