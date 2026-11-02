'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';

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

const LimitField = ({ id, label, help, value, onChange, guideId }) => {
    const anyTime = value === null || value === undefined;
    return (
        <Form.Group {...guideAnchor(guideId)}>
            <Form.Label>{label}</Form.Label>
            <Form.Check
                type="switch"
                id={`${id}-any-time`}
                label="Any time"
                checked={anyTime}
                onChange={(e) => onChange(e.target.checked ? null : DEFAULT_LIMIT_MINUTES)}
                className="mb-2"
            />
            {!anyTime && (
                <div className="d-flex align-items-center gap-2">
                    <Form.Control
                        id={id}
                        type="number"
                        min="0"
                        max="1440"
                        step="5"
                        value={value}
                        onChange={(e) => onChange(e.target.value === '' ? 0 : parseInt(e.target.value, 10))}
                        required
                    />
                    <span className="text-muted fs-13">minutes</span>
                </div>
            )}
            <Form.Text className="text-muted">{help}</Form.Text>
        </Form.Group>
    );
};

const PunchWindowFields = ({ value, onChange, idPrefix, guidePrefix }) => (
    <Row className="g-3 mt-1">
        <Col md={6}>
            <LimitField
                id={`${idPrefix}-punch-before`}
                guideId={`${guidePrefix}.field.punch_before_shift_minutes`}
                label="Accept punches before shift start"
                help="Punches earlier than this are ignored."
                value={value.punch_before_shift_minutes}
                onChange={(v) => onChange('punch_before_shift_minutes', v)}
            />
        </Col>
        <Col md={6}>
            <LimitField
                id={`${idPrefix}-punch-after`}
                guideId={`${guidePrefix}.field.punch_after_shift_minutes`}
                label="Accept punches after shift end"
                help="Punches later than this are ignored."
                value={value.punch_after_shift_minutes}
                onChange={(v) => onChange('punch_after_shift_minutes', v)}
            />
        </Col>
        <Col md={6} {...guideAnchor(`${guidePrefix}.field.day_start_time`)}>
            <Form.Group>
                <Form.Label htmlFor={`${idPrefix}-day-start`}>Day starts at</Form.Label>
                <Form.Control
                    id={`${idPrefix}-day-start`}
                    type="time"
                    value={value.day_start_time}
                    onChange={(e) => onChange('day_start_time', e.target.value || '00:00')}
                    required
                />
                <Form.Text className="text-muted">
                    A punch before this time counts for the previous day. Night shifts keep their morning check-out either way.
                </Form.Text>
            </Form.Group>
        </Col>
    </Row>
);

export const formatPunchLimit = (minutes, side) => {
    if (minutes === null || minutes === undefined) return 'Any time';
    if (minutes === 0) return side === 'before' ? 'From shift start' : 'Until shift end';
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const span = [hours ? `${hours}h` : '', rest ? `${rest}m` : ''].filter(Boolean).join(' ');
    return `${span} ${side} shift`;
};

export default PunchWindowFields;
