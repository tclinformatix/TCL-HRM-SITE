'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Form } from 'react-bootstrap';
import { CrudModal, RHFDatePicker, todayDhaka, zodResolver } from '@/core';

export const syncActualsSchema = z.object({
  as_of: z.string().trim().min(1, 'As Of date is required.'),
});

export default function SyncActualsModal({ show, onHide, onConfirm, loading }) {
  const form = useForm({
    resolver: zodResolver(syncActualsSchema),
    defaultValues: { as_of: todayDhaka() },
    mode: 'onBlur',
  });

  const { reset } = form;

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    reset({ as_of: todayDhaka() });
  }, [show, reset]);

  const onValidSubmit = (data) => {
    onConfirm?.({ as_of: data.as_of });
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Sync Actuals"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Sync"
      submitting={Boolean(loading)}
    >
      <RHFDatePicker name="as_of" label="As Of Date" required />
      <Form.Text className="text-muted fs-11 mt-1 d-block">
        Synchronize committed and actual cost values up to the selected date.
      </Form.Text>
    </CrudModal>
  );
}
