'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFTextInput,
  RHFDatePicker,
  RHFTextarea,
  zodResolver,
  subAnchor,
  showToast,
} from '@/core';
import { companyHolidayApi } from '../utils/companyHolidayApi';
import {
  DAYS_OF_WEEK,
  editCompanyHolidaySchema,
  buildCompanyHolidayUpdatePayload,
} from '../config/form.config';

const DEFAULT_VALUES = {
  company: '',
  location: '',
  name: '',
  date: '',
  end_date: '',
  description: '',
  is_recurring_weekly: false,
  is_recurring_monthly: false,
  is_recurring_yearly: false,
  recurring_weekly: 0,
  recurring_monthly: 0,
  recurring_yearly: 0,
  non_working_days: '',
};

const toFormValues = (rec) => ({
  company: String(rec?.company?.id || rec?.company || ''),
  location: String(rec?.location_info?.id || rec?.location?.id || rec?.location || ''),
  name: rec?.name || '',
  date: rec?.date || '',
  end_date: rec?.end_date || '',
  description: rec?.description || '',
  is_recurring_weekly: Boolean(rec?.is_recurring_weekly),
  is_recurring_monthly: Boolean(rec?.is_recurring_monthly),
  is_recurring_yearly: Boolean(rec?.is_recurring_yearly),
  recurring_weekly: Number(rec?.recurring_weekly || 0),
  recurring_monthly: Number(rec?.recurring_monthly || 0),
  recurring_yearly: Number(rec?.recurring_yearly || 0),
  non_working_days: rec?.non_working_days || '',
});

/**
 * Edit Company Holiday Modal (Mode B — Zod + React Hook Form + CrudModal)
 * Hydrates full record details (including description) on open.
 */
export default function EditCompanyHolidayModal({
  show,
  onHide,
  onSubmit,
  record,
  submitting = false,
  guideId = 'holiday.company.edit',
}) {
  const [activeRecord, setActiveRecord] = useState(record || null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const form = useForm({
    resolver: zodResolver(editCompanyHolidaySchema),
    defaultValues: DEFAULT_VALUES,
  });

  const {
    watch,
    setValue,
    reset,
    clearErrors,
    formState: { errors },
  } = form;

  const watchedCompany = watch('company');
  const watchedWeekly = watch('is_recurring_weekly');
  const watchedMonthly = watch('is_recurring_monthly');
  const watchedYearly = watch('is_recurring_yearly');
  const watchedNonWorkingDays = watch('non_working_days');
  const watchedDate = watch('date');
  const wasOpenRef = useRef(false);
  const lastRecordIdRef = useRef(null);

  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      lastRecordIdRef.current = null;
      setLoadingDetails(false);
      return;
    }

    if (!record) return;

    const recordId = record.id ?? null;
    if (wasOpenRef.current && recordId !== null && lastRecordIdRef.current === recordId) {
      return;
    }

    wasOpenRef.current = true;
    lastRecordIdRef.current = recordId;
    setActiveRecord(record);
    reset(toFormValues(record));

    let cancelled = false;
    if (record.id) {
      setLoadingDetails(true);
      companyHolidayApi
        .getById(record.id)
        .then((details) => {
          if (cancelled || !details) return;
          setActiveRecord(details);
          reset(toFormValues(details));
        })
        .catch(() => {
          if (!cancelled) {
            showToast('Could not load full holiday details; showing table summary.', 'warning');
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingDetails(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [show, record, reset]);

  const handleRecurringChange = (field, checked) => {
    setValue(field, checked, { shouldValidate: true });
    if (checked) {
      if (field !== 'is_recurring_weekly') setValue('is_recurring_weekly', false);
      if (field !== 'is_recurring_monthly') setValue('is_recurring_monthly', false);
      if (field !== 'is_recurring_yearly') setValue('is_recurring_yearly', false);
    }
    clearErrors(['date', 'end_date', 'non_working_days']);
  };

  const handleToggleDay = (day) => {
    const current = watchedNonWorkingDays
      ? watchedNonWorkingDays.split(',').filter(Boolean)
      : [];
    const next = current.includes(day)
      ? current.filter((d) => d !== day)
      : [...current, day];
    setValue('non_working_days', next.join(','), { shouldValidate: true });
  };

  const handleFormSubmit = (values) => {
    onSubmit?.(buildCompanyHolidayUpdatePayload(values), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Company Holiday"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      loading={loadingDetails}
      loadingMessage="Loading holiday details..."
      submitLabel="Update Holiday"
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          isEdit={true}
          record={activeRecord}
          companyName={activeRecord?.company?.name || activeRecord?.company_name}
          utilsApi={companyHolidayApi.getUtils}
          col={6}
          {...subAnchor(guideId, 'field.company')}
        />

        <Col md={6} {...subAnchor(guideId, 'field.location')}>
          <RHFDropdown
            name="location"
            type="location"
            label="Location"
            placeholder="All Locations"
            utilsApi={companyHolidayApi.getUtils}
            companyId={watchedCompany}
            disabled={!watchedCompany}
            isClearable
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Holiday Name"
            placeholder="Enter holiday name"
            required
            maxLength={150}
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.type')}>
          <Form.Label className="d-block mb-2">Holiday Type</Form.Label>
          <div className="d-flex align-items-center gap-4 flex-wrap">
            <Form.Check
              type="checkbox"
              id="edit-is_recurring_weekly"
              label="Weekly"
              checked={Boolean(watchedWeekly)}
              onChange={(e) => handleRecurringChange('is_recurring_weekly', e.target.checked)}
            />
            <Form.Check
              type="checkbox"
              id="edit-is_recurring_monthly"
              label="Monthly"
              checked={Boolean(watchedMonthly)}
              onChange={(e) => handleRecurringChange('is_recurring_monthly', e.target.checked)}
            />
            <Form.Check
              type="checkbox"
              id="edit-is_recurring_yearly"
              label="Yearly"
              checked={Boolean(watchedYearly)}
              onChange={(e) => handleRecurringChange('is_recurring_yearly', e.target.checked)}
            />
            <span className="text-muted fs-13">One-time (Default)</span>
          </div>
          {errors.is_recurring_weekly?.message && (
            <div className="text-danger mt-1 fs-12">{errors.is_recurring_weekly.message}</div>
          )}
        </Col>

        {watchedWeekly ? (
          <Col md={12} {...subAnchor(guideId, 'field.non_working_days')}>
            <Form.Group>
              <Form.Label className="d-block mb-2">
                Non-working Days <span className="text-danger">*</span>
              </Form.Label>
              <div className="d-flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map((day) => {
                  const isSelected = (watchedNonWorkingDays || '')
                    .split(',')
                    .includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleToggleDay(day.value)}
                      className={`btn btn-sm rounded-pill px-3 py-1 transition-all ${isSelected ? 'btn-primary shadow-sm' : 'btn-outline-secondary'
                        }`}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
              {errors.non_working_days?.message && (
                <div className="text-danger mt-2 fs-12">{errors.non_working_days.message}</div>
              )}
            </Form.Group>
          </Col>
        ) : (
          <>
            <Col md={6} {...subAnchor(guideId, 'field.date')}>
              <RHFDatePicker
                name="date"
                label="Start Date"
                required
              />
            </Col>
            <Col md={6} {...subAnchor(guideId, 'field.end_date')}>
              <RHFDatePicker
                name="end_date"
                label="End Date"
                min={watchedDate || undefined}
                required
              />
            </Col>
          </>
        )}

        <Col md={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            placeholder="Enter holiday description"
            rows={3}
            maxLength={500}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
