'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  ActionConfirmModal,
  CrudModal,
  HistoryViewModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  RecordHistoryModal,
  handleFormError,
  showToast,
  useModal,
  zodResolver,
} from '@/core';
import { scopeApi } from '../../../_features/scope/utils/scopeApi';
import DeliverablesTable from './DeliverablesTable';
import ScopeItemsTable from './ScopeItemsTable';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const deliverableSchema = z.object({
  code: z.string().trim().min(1, 'Code is required.'),
  name: z.string().trim().min(1, 'Name is required.'),
  deliverable_type: z.string().optional().default('product'),
  due_date: optStr,
  acceptance_criteria: z.string().optional().default(''),
  description: z.string().optional().default(''),
});

export const scopeItemSchema = z.object({
  code: z.string().trim().min(1, 'Code is required.'),
  name: z.string().trim().min(1, 'Name is required.'),
  inclusion: z.string().optional().default('in_scope'),
  estimated_effort_hours: optStr,
  parent_item: optStr,
  deliverable: optStr,
});

export default function ScopeAndDeliverables({
  detail,
  can,
  loadDetail,
  deliverableTypeOptions,
  inclusionOptions,
}) {
  const isDraft = detail?.status?.toLowerCase() === 'draft';

  const deliverableModal = useModal();
  const scopeItemModal = useModal();
  const [editingDeliverable, setEditingDeliverable] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  const [deliverableHistoryOpen, setDeliverableHistoryOpen] = useState(false);
  const [selectedDeliverableForHistory, setSelectedDeliverableForHistory] =
    useState(null);
  const [deliverableModelHistoryOpen, setDeliverableModelHistoryOpen] =
    useState(false);

  const [scopeItemHistoryOpen, setScopeItemHistoryOpen] = useState(false);
  const [selectedScopeItemForHistory, setSelectedScopeItemForHistory] =
    useState(null);
  const [scopeItemModelHistoryOpen, setScopeItemModelHistoryOpen] =
    useState(false);

  const [acting, setActing] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState({
    show: false,
    type: null,
    record: null,
  });

  const triggerDelete = (type, record) => {
    setDeleteConfirm({ show: true, type, record });
  };

  const actOnItem = async (fn, successMsg) => {
    setActing(true);
    try {
      await fn();
      showToast(successMsg, 'success');
      await loadDetail();
    } catch (err) {
      showToast(err?.message || 'Action failed.', 'danger');
    } finally {
      setActing(false);
    }
  };

  const handleDeleteConfirm = async () => {
    const { type, record } = deleteConfirm;
    setDeleteConfirm((prev) => ({ ...prev, show: false }));
    if (!record) return;

    if (type === 'deliverable') {
      await actOnItem(
        () => scopeApi.removeDeliverable(record.id),
        'Deliverable removed successfully.'
      );
    } else if (type === 'scopeItem') {
      await actOnItem(
        () => scopeApi.removeScopeItem(record.id),
        'Scope item removed successfully.'
      );
    }
  };

  const deliverablesList = detail?.deliverables || [];
  const scopeItemsList = detail?.scope_items || [];

  return (
    <>
      <DeliverablesTable
        data={deliverablesList}
        can={can}
        isDraft={isDraft}
        acting={acting}
        onHistory={(d) => {
          setSelectedDeliverableForHistory(d);
          setDeliverableHistoryOpen(true);
        }}
        onEdit={(d) => {
          setEditingDeliverable(d);
          deliverableModal.show();
        }}
        onDelete={(d) => triggerDelete('deliverable', d)}
        onAuditHistoryClick={() => setDeliverableModelHistoryOpen(true)}
        onAddClick={() => {
          setEditingDeliverable(null);
          deliverableModal.show();
        }}
      />

      <ScopeItemsTable
        data={scopeItemsList}
        can={can}
        isDraft={isDraft}
        acting={acting}
        onHistory={(s) => {
          setSelectedScopeItemForHistory(s);
          setScopeItemHistoryOpen(true);
        }}
        onEdit={(s) => {
          setEditingItem(s);
          scopeItemModal.show();
        }}
        onDelete={(s) => triggerDelete('scopeItem', s)}
        onAuditHistoryClick={() => setScopeItemModelHistoryOpen(true)}
        onAddClick={() => {
          setEditingItem(null);
          scopeItemModal.show();
        }}
      />

      <DeliverableModal
        show={deliverableModal.open}
        onHide={deliverableModal.hide}
        baselineId={detail?.id}
        record={editingDeliverable}
        deliverableTypeOptions={deliverableTypeOptions}
        onSuccess={loadDetail}
      />

      <ScopeItemModal
        show={scopeItemModal.open}
        onHide={scopeItemModal.hide}
        baselineId={detail?.id}
        record={editingItem}
        scopeItems={scopeItemsList}
        deliverables={deliverablesList}
        inclusionOptions={inclusionOptions}
        onSuccess={loadDetail}
      />

      {deliverableHistoryOpen && selectedDeliverableForHistory && (
        <RecordHistoryModal
          show={deliverableHistoryOpen}
          onHide={() => {
            setDeliverableHistoryOpen(false);
            setSelectedDeliverableForHistory(null);
          }}
          fetchData={() =>
            scopeApi.deliverableHistory(selectedDeliverableForHistory.id)
          }
          modelName={`Deliverable: ${selectedDeliverableForHistory.name}`}
        />
      )}

      {deliverableModelHistoryOpen && (
        <HistoryViewModal
          show={deliverableModelHistoryOpen}
          onHide={() => setDeliverableModelHistoryOpen(false)}
          fetchData={scopeApi.deliverableModelHistory}
        />
      )}

      {scopeItemHistoryOpen && selectedScopeItemForHistory && (
        <RecordHistoryModal
          show={scopeItemHistoryOpen}
          onHide={() => {
            setScopeItemHistoryOpen(false);
            setSelectedScopeItemForHistory(null);
          }}
          fetchData={() =>
            scopeApi.scopeItemHistory(selectedScopeItemForHistory.id)
          }
          modelName={`Scope Item: ${selectedScopeItemForHistory.name}`}
        />
      )}

      {scopeItemModelHistoryOpen && (
        <HistoryViewModal
          show={scopeItemModelHistoryOpen}
          onHide={() => setScopeItemModelHistoryOpen(false)}
          fetchData={scopeApi.scopeItemModelHistory}
        />
      )}

      <ActionConfirmModal
        show={deleteConfirm.show}
        onHide={() =>
          setDeleteConfirm({ show: false, type: null, record: null })
        }
        onConfirm={handleDeleteConfirm}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message={`Are you sure you want to delete this ${
          deleteConfirm.type === 'deliverable' ? 'deliverable' : 'scope item'
        }?`}
        itemName={deleteConfirm.record?.name || deleteConfirm.record?.code}
        submitting={acting}
      />
    </>
  );
}

function DeliverableModal({
  show,
  onHide,
  baselineId,
  record,
  deliverableTypeOptions = [],
  onSuccess,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(deliverableSchema),
    defaultValues: {
      code: '',
      name: '',
      deliverable_type: 'product',
      due_date: '',
      acceptance_criteria: '',
      description: '',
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
      code: record?.code || '',
      name: record?.name || '',
      deliverable_type:
        record?.deliverable_type ||
        deliverableTypeOptions[0]?.value ||
        'product',
      due_date: record?.due_date || '',
      acceptance_criteria: record?.acceptance_criteria || '',
      description: record?.description || '',
    });
  }, [show, record, deliverableTypeOptions, reset]);

  const onValidSubmit = async (data) => {
    try {
      const body = {
        code: data.code.trim(),
        name: data.name.trim(),
        deliverable_type: data.deliverable_type,
        due_date: data.due_date || null,
        acceptance_criteria: data.acceptance_criteria || '',
        description: data.description || '',
      };
      if (isEdit) {
        await scopeApi.updateDeliverable(record.id, body);
      } else {
        await scopeApi.createDeliverable({
          scope_baseline: baselineId,
          ...body,
        });
      }
      showToast(
        isEdit ? 'Deliverable updated.' : 'Deliverable added.',
        'success'
      );
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save deliverable.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Deliverable' : 'Add Deliverable'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Add'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFTextInput name="code" label="Code" required autoFocus={!isEdit} />
        </Col>
        <Col md={6}>
          <RHFTextInput name="name" label="Name" required autoFocus={isEdit} />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="deliverable_type"
            label="Type"
            options={deliverableTypeOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="due_date" label="Due Date" />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="acceptance_criteria"
            label="Acceptance Criteria"
            rows={2}
          />
        </Col>
        <Col md={12}>
          <RHFTextarea name="description" label="Description" rows={2} />
        </Col>
      </Row>
    </CrudModal>
  );
}

function ScopeItemModal({
  show,
  onHide,
  baselineId,
  record,
  scopeItems = [],
  deliverables = [],
  inclusionOptions = [],
  onSuccess,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(scopeItemSchema),
    defaultValues: {
      code: '',
      name: '',
      inclusion: 'in_scope',
      estimated_effort_hours: '',
      parent_item: '',
      deliverable: '',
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
      code: record?.code || '',
      name: record?.name || '',
      inclusion: record?.inclusion || 'in_scope',
      estimated_effort_hours:
        record?.estimated_effort_hours != null
          ? String(record.estimated_effort_hours)
          : '',
      parent_item: record?.parent_item || record?.parent || '',
      deliverable: record?.deliverable || '',
    });
  }, [show, record, reset]);

  const parentOptions = useMemo(
    () =>
      scopeItems
        .filter((x) => x.id !== record?.id)
        .map((x) => ({
          value: String(x.id),
          label: `${x.name} (${x.code || 'No Code'})`,
        })),
    [scopeItems, record]
  );

  const delOptions = useMemo(
    () =>
      deliverables.map((x) => ({
        value: String(x.id),
        label: `${x.name} (${x.code || 'No Code'})`,
      })),
    [deliverables]
  );

  const onValidSubmit = async (data) => {
    try {
      const body = {
        code: data.code.trim(),
        name: data.name.trim(),
        inclusion: data.inclusion,
        estimated_effort_hours:
          data.estimated_effort_hours === ''
            ? null
            : Number(data.estimated_effort_hours),
        parent_item: data.parent_item || null,
        deliverable: data.deliverable || null,
      };
      if (isEdit) {
        await scopeApi.updateScopeItem(record.id, body);
      } else {
        await scopeApi.createScopeItem({ scope_baseline: baselineId, ...body });
      }
      showToast(
        isEdit ? 'Scope item updated.' : 'Scope item added.',
        'success'
      );
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to save scope item.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Scope Item' : 'Add Scope Item'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Add'}
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFTextInput name="code" label="Code" required autoFocus={!isEdit} />
        </Col>
        <Col md={8}>
          <RHFTextInput name="name" label="Name" required autoFocus={isEdit} />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="inclusion"
            label="Inclusion"
            options={inclusionOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="estimated_effort_hours"
            label="Effort (hours)"
          />
        </Col>
        <Col md={8}>
          <RHFSearchableDropdown
            name="parent_item"
            label="Parent Item"
            options={parentOptions}
            placeholder="Select parent (optional)..."
            showIcon={false}
          />
        </Col>
        <Col md={12}>
          <RHFSearchableDropdown
            name="deliverable"
            label="Associated Deliverable"
            options={delOptions}
            placeholder="Select deliverable (optional)..."
            showIcon={false}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
