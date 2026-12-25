'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { useFormContext } from 'react-hook-form';
import { RHFNumberInput, RHFTimePicker, subAnchor } from '@/core';

// Which punches count toward a day. A null limit means "any time": the punch belongs to
// whichever day it falls in, split at the day start time.
export const DEFAULT_PUNCH_WINDOW = {
  punch_before_shift_minutes: null,
  punch_after_shift_minutes: null,
  day_start_time: '00:00',
};

export const punchWindowFromRecord = (record) => ({
  punch_before_shift_minutes: record?.punch_before_shift_minutes ?? null,
  punch_after_shift_minutes: record?.punch_after_shift_minutes ?? null,
  day_start_time: (record?.day_start_time || '00:00').slice(0, 5),
});

const DEFAULT_LIMIT_MINUTES = 60;

function LimitField({ id, name, label, help, anchorProps }) {
  const { control, watch, setValue } = useFormContext();
  const value = watch(name);
  const anyTime = value === null || value === undefined;

  return (
    <Form.Group {...anchorProps}>
      <Form.Label className="fs-13 fw-semibold">{label}</Form.Label>
      <Form.Check
        type="switch"
        id={`${id}-any-time`}
        label="Any time"
        checked={anyTime}
        onChange={(e) =>
          setValue(name, e.target.checked ? null : DEFAULT_LIMIT_MINUTES, {
            shouldDirty: true,
            shouldValidate: true,
          })
        }
        className="mb-2"
      />
      {!anyTime && (
        <RHFNumberInput
          id={id}
          name={name}
          control={control}
          min={0}
          max={1440}
          step={5}
          suffixText="minutes"
          required
          className="mb-1"
        />
      )}
      <Form.Text className="text-muted">{help}</Form.Text>
    </Form.Group>
  );
}

export default function PunchWindowFields({ idPrefix, guideId }) {
  const { control } = useFormContext();

  return (
    <Row className="g-3 mt-1">
      <Col md={6}>
        <LimitField
          id={`${idPrefix}-punch-before`}
          name="punch_before_shift_minutes"
          anchorProps={subAnchor(guideId, 'field.punch_before_shift_minutes')}
          label="Accept punches before shift start"
          help="Punches earlier than this are ignored."
        />
      </Col>
      <Col md={6}>
        <LimitField
          id={`${idPrefix}-punch-after`}
          name="punch_after_shift_minutes"
          anchorProps={subAnchor(guideId, 'field.punch_after_shift_minutes')}
          label="Accept punches after shift end"
          help="Punches later than this are ignored."
        />
      </Col>
      <Col md={6} {...subAnchor(guideId, 'field.day_start_time')}>
        <RHFTimePicker
          id={`${idPrefix}-day-start`}
          name="day_start_time"
          control={control}
          label="Day starts at"
          required
          helperText="A punch before this time counts for the previous day. Night shifts keep their morning check-out either way."
          className="mb-0"
        />
      </Col>
    </Row>
  );
}

export const formatPunchLimit = (minutes, side) => {
  if (minutes === null || minutes === undefined) return 'Any time';
  if (minutes === 0) return side === 'before' ? 'From shift start' : 'Until shift end';
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const span = [hours ? `${hours}h` : '', rest ? `${rest}m` : ''].filter(Boolean).join(' ');
  return `${span} ${side} shift`;
};
