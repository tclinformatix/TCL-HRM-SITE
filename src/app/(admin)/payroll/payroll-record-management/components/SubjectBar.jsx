'use client';

import React from 'react';
import { Card, CardBody } from 'react-bootstrap';

/** The strip that says, or asks, whose records a tab is showing. */
export default function SubjectBar({ children, aside = null }) {
  return (
    <Card className="border mb-3">
      <CardBody className="py-3 d-flex flex-wrap align-items-end justify-content-between gap-3">
        <div className="flex-grow-1" style={{ maxWidth: 420, minWidth: 0 }}>
          {children}
        </div>
        {aside}
      </CardBody>
    </Card>
  );
}
