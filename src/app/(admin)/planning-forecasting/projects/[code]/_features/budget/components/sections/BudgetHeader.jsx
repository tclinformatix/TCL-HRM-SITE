'use client'

import { Card, CardBody } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { budgetApi } from '../../utils/budgetApi'

export default function BudgetHeader({ budget, can, onEdit, onDelete, openHistory }) {
  if (!budget) return null

  return (
    <Card className="border mb-3 shadow-sm">
      <CardBody className="py-2">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <span className="fw-semibold fs-15 text-primary d-flex align-items-center gap-1">
              <IconifyIcon icon="solar:wallet-money-broken" />
              {budget.title}
            </span>
            <span className="text-muted small">Code: <strong className="font-monospace text-dark">{budget.code}</strong></span>
            <span className="text-muted small">Class: <strong className="text-uppercase text-dark">{budget.budget_class}</strong></span>
            {budget.description && <span className="text-muted small">Description: <span className="text-dark">{budget.description}</span></span>}
          </div>
          <div className="d-flex gap-1 flex-wrap align-items-center">
            {can.update && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:pen-2-broken"
                onClick={onEdit}
                title="Edit Budget Details"
              >
                Edit
              </AppButton>
            )}
            {can.delete && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:trash-bin-trash-broken"
                onClick={onDelete}
                title="Delete Budget"
              >
                Delete
              </AppButton>
            )}
            {can.auditView && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:history-broken"
                onClick={() => openHistory(() => budgetApi.history(budget.id), `Budget: ${budget.title}`)}
                title="View Budget History"
              >
                History
              </AppButton>
            )}
            <ModelHistoryButton
              show={can.auditViewModel}
              size="sm"
              onClick={() => openHistory(() => budgetApi.modelHistory(), 'Budget Model History')}
              title="View Budget Model Audit History"
            />
          </div>
        </div>
      </CardBody>
    </Card>
  )
}
