'use client';

import { useState } from 'react';
import { Badge, Card, CardBody, Collapse } from 'react-bootstrap';
import { IconifyIcon } from '@/core';
import TableView from '@/components/table/TableView';
import { useBudgetVersionTableConfig } from '../../../hooks/useBudgetVersionTableConfig';
import BudgetAnalysisSection from './BudgetAnalysisSection';

export default function BudgetVersionsAnalysisCard({
  versions = [],
  budgetHeaderId,
  estimatedCost,
  grandTotal,
  remainingAmount,
  canExport = false,
  canAnalysis = false,
}) {
  const { columns } = useBudgetVersionTableConfig();
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [analysisOpen, setAnalysisOpen] = useState(false);

  if (!Array.isArray(versions) || versions.length === 0) {
    return null;
  }

  const toggleVersions = () => {
    if (versionsOpen) setAnalysisOpen(false);
    setVersionsOpen((isOpen) => !isOpen);
  };

  return (
    <Card className="mb-3">
      <CardBody className="py-2">
        <div className="d-flex align-items-center flex-wrap gap-3">
          <button
            type="button"
            className="btn btn-link p-0 text-decoration-none d-flex align-items-center gap-1"
            style={{ fontSize: '0.75rem', letterSpacing: '0.06em' }}
            onClick={toggleVersions}
            aria-expanded={versionsOpen}
          >
            <IconifyIcon
              icon={versionsOpen ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
              className="fs-14 text-muted"
            />
            <span className="text-uppercase text-muted fw-semibold">Budget Versions</span>
            <Badge
              bg="secondary"
              className="bg-opacity-10 text-secondary fw-normal ms-1"
              style={{ fontSize: '0.68rem' }}
            >
              {versions.length}
            </Badge>
          </button>

          {versionsOpen && canAnalysis && (
            <button
              type="button"
              className="btn btn-link p-0 d-inline-flex align-items-center gap-1 text-decoration-none fs-13 fw-semibold text-secondary shadow-none border-0"
              onClick={() => setAnalysisOpen((o) => !o)}
              aria-expanded={analysisOpen}
            >
              <IconifyIcon
                icon={analysisOpen ? 'solar:eye-closed-broken' : 'solar:eye-broken'}
                className="fs-16"
              />
              {analysisOpen ? 'Hide Analytics' : 'Show Analytics'}
            </button>
          )}
        </div>

        <Collapse in={versionsOpen}>
          <div className="mt-2 w-100">
            <TableView data={versions} columns={columns} showSerial={false} bordered />
          </div>
        </Collapse>

        <Collapse in={analysisOpen} mountOnEnter unmountOnExit>
          <div className="mt-2 w-100">
            <BudgetAnalysisSection
              budgetHeaderId={budgetHeaderId}
              estimatedCost={estimatedCost}
              grandTotal={grandTotal}
              remainingAmount={remainingAmount}
              canExport={canExport}
            />
          </div>
        </Collapse>
      </CardBody>
    </Card>
  );
}
