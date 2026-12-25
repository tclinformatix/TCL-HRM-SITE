'use client';

import React from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useWatch } from 'react-hook-form';
import {
  RHFSwitch,
  RHFNumberInput,
  RHFTextarea,
  AppBadge,
  IconifyIcon,
  subAnchor,
} from '@/core';
import { formatTimeLimit, formatTimeLimitDisplay } from '../utils/signatoryEngineApi';

const RULE_SWITCHES = [
  {
    name: 'allow_project_manager_override',
    label: 'Project Manager Override',
    description: 'Allows the Project Manager to override pending approvals.',
  },
  {
    name: 'allow_project_manager_first_signatory',
    label: 'Project Manager as 1st Signatory',
    description: 'Adds the Project Manager as the first approval step.',
  },
  {
    name: 'allow_line_manager_first_signatory',
    label: 'Line Manager as 1st Signatory',
    description: 'Routes requests to the requester’s Line Manager first.',
  },
  {
    name: 'allow_department_head_first_signatory',
    label: 'Department Head as 1st Signatory',
    description: 'Routes requests to the requester’s Department Head first.',
  },
  {
    name: 'allow_roles_to_override',
    label: 'Role-Based Override',
    description: 'Allows configured override roles to bypass sequential layers.',
  },
  {
    name: 'allow_project_signatory',
    label: 'Project-Specific Signatories',
    description: 'Uses project-level signatories alongside engine layers.',
  },
];

export default function EngineRulesFields({ control, guideId }) {
  const [allowTimeLimit, days, hours, minutes, seconds] = useWatch({
    control,
    name: [
      'allow_time_limit',
      'time_limit_days',
      'time_limit_hours',
      'time_limit_minutes',
      'time_limit_seconds',
    ],
  });

  const formattedLimit = allowTimeLimit
    ? formatTimeLimit({ days, hours, minutes, seconds })
    : null;

  return (
    <>
      <Row className="g-3 mb-3">
        <Col xs={12} {...subAnchor(guideId, 'field.is_active')}>
          <Card className="border bg-light-subtle mb-0">
            <Card.Body className="py-2 px-3">
              <RHFSwitch
                name="is_active"
                label="Engine Active"
                description="Inactive engines pause approval routing for this task type."
                className="mb-0"
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <div className="mb-3" {...subAnchor(guideId, 'field.rules')}>
        <div className="d-flex align-items-center gap-2 mb-2">
          <IconifyIcon icon="solar:tuning-2-broken" className="text-primary fs-16" />
          <span className="fs-13 fw-bold text-dark">Routing & Override Rules</span>
        </div>
        <Card className="border mb-0">
          <Card.Body className="p-3">
            <Row className="g-3">
              {RULE_SWITCHES.map((item) => (
                <Col md={6} key={item.name}>
                  <RHFSwitch
                    name={item.name}
                    label={item.label}
                    description={item.description}
                    className="mb-0"
                  />
                </Col>
              ))}
            </Row>
          </Card.Body>
        </Card>
      </div>

      <div className="mb-3" {...subAnchor(guideId, 'field.time_limit')}>
        <Card className="border mb-0">
          <Card.Body className="p-3">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <RHFSwitch
                name="allow_time_limit"
                label="Enforce Approval Time Limit"
                description="Set an SLA window for signatories to act before escalation or timeout."
                className="mb-0"
              />
              {allowTimeLimit && (
                <AppBadge variant={formattedLimit ? 'warning' : 'secondary'} size="sm">
                  {formattedLimit ? formatTimeLimitDisplay(formattedLimit) : 'Set duration > 0'}
                </AppBadge>
              )}
            </div>

            {allowTimeLimit && (
              <Row className="g-2 mt-2 pt-2 border-top">
                <Col xs={6} sm={3}>
                  <RHFNumberInput
                    name="time_limit_days"
                    label="Days"
                    min={0}
                    max={365}
                    step={1}
                    placeholder="0"
                  />
                </Col>
                <Col xs={6} sm={3}>
                  <RHFNumberInput
                    name="time_limit_hours"
                    label="Hours"
                    min={0}
                    max={23}
                    step={1}
                    placeholder="0"
                  />
                </Col>
                <Col xs={6} sm={3}>
                  <RHFNumberInput
                    name="time_limit_minutes"
                    label="Minutes"
                    min={0}
                    max={59}
                    step={1}
                    placeholder="0"
                  />
                </Col>
                <Col xs={6} sm={3}>
                  <RHFNumberInput
                    name="time_limit_seconds"
                    label="Seconds"
                    min={0}
                    max={59}
                    step={1}
                    placeholder="0"
                  />
                </Col>
              </Row>
            )}
          </Card.Body>
        </Card>
      </div>

      <div {...subAnchor(guideId, 'field.description')}>
        <RHFTextarea
          name="description"
          label="Description"
          placeholder="Optional notes about when this approval workflow applies..."
          rows={3}
        />
      </div>
    </>
  );
}
