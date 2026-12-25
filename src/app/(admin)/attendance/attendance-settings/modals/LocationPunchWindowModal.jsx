'use client';

import React, { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { CrudModal, zodResolver } from '@/core';
import { punchWindowSchema } from '../schemas/attendanceSettingsSchema';
import PunchWindowFields, {
  DEFAULT_PUNCH_WINDOW,
  punchWindowFromRecord,
} from '../components/PunchWindowFields';

/**
 * Sets one location's punch window (Mode B — Zod + React Hook Form + CrudModal).
 * Starts from the location's override, or from the company's values when it has none yet.
 */
export default function LocationPunchWindowModal({
  show,
  onHide,
  onSubmit,
  location = null,
  companySettings = null,
  submitting = false,
  guideId = 'attendance-settings.location',
}) {
  const form = useForm({
    resolver: zodResolver(punchWindowSchema),
    defaultValues: DEFAULT_PUNCH_WINDOW,
  });

  const { reset } = form;
  const wasOpenRef = useRef(false);
  const lastLocationIdRef = useRef(null);

  useEffect(() => {
    const locId = location?.location ?? null;
    if (show && location && (!wasOpenRef.current || lastLocationIdRef.current !== locId)) {
      reset(punchWindowFromRecord(location.override || companySettings));
      lastLocationIdRef.current = locId;
    }
    wasOpenRef.current = show;
  }, [show, location, companySettings, reset]);

  const handleFormSubmit = (values) => {
    onSubmit?.(values, form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title={`Punch Window — ${location?.location_name || ''}`}
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitLabel={location?.override ? 'Update Override' : 'Save Override'}
      submitting={submitting}
    >
      <p className="text-muted fs-13 mb-2">
        These values replace the company&apos;s punch window for everyone working at this location.
      </p>
      <PunchWindowFields idPrefix="location" guideId={guideId} />
    </CrudModal>
  );
}
