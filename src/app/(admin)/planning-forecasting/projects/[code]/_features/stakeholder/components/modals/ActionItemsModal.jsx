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
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { actionItemApi } from '../../utils/stakeholderApi';
import { issueApi, riskApi } from '../../../risk/utils/riskApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const meetingActionItemSchema = z.object({
  description: z.string().trim().min(1, 'Description is required.'),
  owner: optStr,
  due_date: optStr,
  status: z.string().optional().default('open'),
  linked_risk: optStr,
  linked_issue: optStr,
});

const ActionItemsModal = ({ show, onHide, meeting, projectCode, record, onSuccess }) => {
  const isEdit = Boolean(record?.id);
  const [utilsData, setUtilsData] = useState(null);
  const [risks, setRisks] = useState([]);
  const [issues, setIssues] = useState([]);

  const form = useForm({
    resolver: zodResolver(meetingActionItemSchema),
    defaultValues: {
      description: '',
      owner: '',
      due_date: '',
      status: 'open',
      linked_risk: '',
      linked_issue: '',
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  useEffect(() => {
    if (!show || !projectCode) return;
    actionItemApi
      .utils(projectCode)
      .then((res) => setUtilsData(res))
      .catch(() => {});
    riskApi
      .list(projectCode)
      .then((res) => setRisks(res?.results || res || []))
      .catch(() => {});
    issueApi
      .list(projectCode)
      .then((res) => setIssues(res?.results || res || []))
      .catch(() => {});
  }, [show, projectCode]);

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
      description: record?.description || '',
      owner: record?.owner ? String(record.owner) : '',
      due_date: record?.due_date || '',
      status: record?.status || 'open',
      linked_risk: record?.linked_risk ? String(record.linked_risk) : '',
      linked_issue: record?.linked_issue ? String(record.linked_issue) : '',
    });
  }, [show, record, reset]);

  const employeeOptions = useOpt(
    utilsData?.employee,
    'employee_id',
    (e) => `${e.employee_full_name} (${e.employee_id})`
  );
  const statusOptions = useOpt(utilsData?.action_item_status);
  const riskOptions = useOpt(risks, 'id', 'title');
  const issueOptions = useOpt(issues, 'id', 'title');

  const onValidSubmit = async (data) => {
    try {
      const body = {
        description: data.description.trim(),
        owner: data.owner || null,
        due_date: data.due_date || null,
        status: data.status || 'open',
        linked_risk: data.linked_risk || null,
        linked_issue: data.linked_issue || null,
      };
      if (isEdit) {
        await actionItemApi.update(record.id, body);
        showToast('Action item updated.', 'success');
      } else {
        await actionItemApi.create({ meeting: meeting.id, ...body });
        showToast('Action item added.', 'success');
      }
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save action item.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={`${isEdit ? 'Edit Action Item' : 'Add Action Item'} · ${meeting?.title || ''}`}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save' : 'Add'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={2}
            required
            placeholder="Describe action..."
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="owner"
            label="Owner"
            options={employeeOptions}
            placeholder="Select Owner"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="due_date" label="Due Date" />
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
        <Col md={4}>
          <RHFSearchableDropdown
            name="linked_risk"
            label="Linked Risk"
            options={riskOptions}
            placeholder="None"
            showIcon={false}
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="linked_issue"
            label="Linked Issue"
            options={issueOptions}
            placeholder="None"
            showIcon={false}
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default ActionItemsModal;
