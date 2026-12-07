'use client';

import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppModal,
  CrudModal,
  RHFDatePicker,
  RHFTextInput,
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import { deliveryCrudApi } from '../../_shared/salesO2cApi';

const DELIVERY_EDIT_SCHEMA = z.object({
  delivery_date: z.string().trim().min(1, 'Date is required.'),
  vehicle_no: z.string().optional().default(''),
  ticket_no: z.string().optional().default(''),
  driver_name: z.string().optional().default(''),
  driver_phone: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  lines: z
    .array(
      z.object({
        line: z.union([z.string(), z.number()]),
        name: z.string().optional().default(''),
        uom: z.string().optional().default(''),
        quantity: z.union([z.string(), z.number()]),
      })
    )
    .default([]),
});

export function EditDeliveryModal({
  show,
  onHide,
  doc,
  record,
  onSubmit,
  onSaved,
  submitting = false,
}) {
  const activeDoc = doc || record;
  const form = useForm({
    resolver: zodResolver(DELIVERY_EDIT_SCHEMA),
    defaultValues: {
      delivery_date: '',
      vehicle_no: '',
      ticket_no: '',
      driver_name: '',
      driver_phone: '',
      notes: '',
      lines: [],
    },
  });
  const { control, reset, formState: { isSubmitting } } = form;
  const { fields } = useFieldArray({ control, name: 'lines' });

  useEffect(() => {
    if (!show || !activeDoc) return;
    reset({
      delivery_date: activeDoc.delivery_date || '',
      vehicle_no: activeDoc.vehicle_no || '',
      driver_name: activeDoc.driver_name || '',
      driver_phone: activeDoc.driver_phone || '',
      ticket_no: activeDoc.ticket_no || '',
      notes: activeDoc.notes || '',
      lines: (activeDoc.lines || []).map((l) => ({
        line: l.sales_order_line,
        name: l.item_name || '',
        uom: l.uom_symbol || '',
        quantity: String(Number(l.quantity)),
      })),
    });
  }, [show, activeDoc, reset]);

  const handleValid = async (values) => {
    const payload = {
      ...values,
      lines: (values.lines || []).map(({ line, quantity }) => ({
        line,
        quantity,
      })),
    };
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }
    await deliveryCrudApi.update(activeDoc.id, payload);
    showToast('Delivery updated', 'success');
    onSaved?.();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Delivery"
      size="lg"
      form={form}
      onSubmit={handleValid}
      submitting={Boolean(submitting || isSubmitting)}
      submitLabel="Save"
      guideId="deliveries/detail.edit"
    >
      <Row className="g-2 mb-3">
        <Col md={4}>
          <RHFDatePicker name="delivery_date" label="Date" required />
        </Col>
        <Col md={4}>
          <RHFTextInput name="vehicle_no" label="Vehicle No." />
        </Col>
        <Col md={4}>
          <RHFTextInput name="ticket_no" label="Ticket No." />
        </Col>
        <Col md={4}>
          <RHFTextInput name="driver_name" label="Driver" />
        </Col>
        <Col md={4}>
          <RHFTextInput name="driver_phone" label="Driver Phone" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="notes" label="Notes" rows={2} />
        </Col>
      </Row>
      <Table bordered size="sm" className="fs-13 align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Item</th>
            <th style={{ width: 160 }}>Quantity</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((f, i) => (
            <tr key={f.id}>
              <td>{f.name}</td>
              <td>
                <Controller
                  control={control}
                  name={`lines.${i}.quantity`}
                  render={({ field }) => (
                    <Form.Control
                      size="sm"
                      type="number"
                      min="0"
                      step="0.001"
                      value={field.value ?? ''}
                      onChange={field.onChange}
                    />
                  )}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </CrudModal>
  );
}

const MARK_DELIVERED_SCHEMA = z.object({
  received_by: z.string().trim().min(1, 'Who received the goods?'),
  arrived_at: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});

export function MarkDeliveredModal({ show, onHide, id, onDone }) {
  const form = useForm({
    resolver: zodResolver(MARK_DELIVERED_SCHEMA),
    defaultValues: { received_by: '', arrived_at: '', notes: '' },
  });
  const { reset, formState: { isSubmitting } } = form;

  useEffect(() => {
    if (show) reset({ received_by: '', arrived_at: '', notes: '' });
  }, [show, reset]);

  const handleValid = async (values) => {
    await deliveryCrudApi.postAction(id, 'mark-delivered', {
      ...values,
      arrived_at: values.arrived_at || null,
    });
    showToast('Marked as delivered', 'success');
    onDone?.();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Mark Delivered"
      form={form}
      onSubmit={handleValid}
      submitLabel="Mark Delivered"
      submitVariant="success"
      submitting={isSubmitting}
    >
      <div className="d-grid gap-2">
        <RHFTextInput
          name="received_by"
          label="Received By"
          placeholder="Name of the person who signed"
          required
        />
        <Form.Group>
          <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
            Arrived At
          </Form.Label>
          <Form.Control
            size="sm"
            type="datetime-local"
            {...form.register('arrived_at')}
          />
          <Form.Text className="fs-11 text-muted">Blank means now.</Form.Text>
        </Form.Group>
        <RHFTextarea name="notes" label="Notes" rows={2} />
      </div>
    </CrudModal>
  );
}

export function UploadPodModal({ show, onHide, id, onDone }) {
  const [files, setFiles] = useState([]);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (show) {
      setFiles([]);
      setDescription('');
    }
  }, [show]);

  const submit = async () => {
    if (!files.length) return showToast('Choose a file.', 'warning');
    setBusy(true);
    try {
      await deliveryCrudApi.uploadAttachment(id, files, description);
      showToast('Proof of delivery uploaded', 'success');
      onDone?.();
    } catch (err) {
      showToast(err?.message || 'Upload failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Upload Proof of Delivery"
      onSubmit={submit}
      submitLabel="Upload"
      submitting={busy}
      submitDisabled={!files.length}
    >
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Files</Form.Label>
        <Form.Control
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => setFiles([...(e.target.files || [])])}
        />
        <Form.Text className="fs-11 text-muted">
          Signed challan, site photos. Up to 5 files per delivery.
        </Form.Text>
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Description</Form.Label>
        <Form.Control
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Form.Group>
    </AppModal>
  );
}
